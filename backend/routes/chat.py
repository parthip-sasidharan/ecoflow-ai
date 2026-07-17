"""
POST /api/chat

RAG-backed chat endpoint. Performs semantic search on the policy
vector DB for context, then invokes ChatGroq via LangChain.
"""

import os
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, UploadFile, Form
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from pydantic import BaseModel

from rag import semantic_search

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    language: Optional[str] = None


@router.post("/api/chat")
async def chat(body: ChatRequest):
    try:
        model = ChatGroq(
            api_key=GROQ_API_KEY,
            model="llama-3.3-70b-versatile",
            temperature=0.5,
            max_tokens=1024,
        )

        # Extract the latest user question for semantic search
        user_messages = [m for m in body.messages if m.role == "user"]
        last_user_message = user_messages[-1] if user_messages else None
        context_string = ""

        if last_user_message:
            try:
                # --- Dual Query Expansion for Cross-Lingual RAG ---
                # 1) English keyword expansion
                query_prompt_en = (
                    "You are a search query generator. Given the user message below, "
                    "generate a comprehensive set of English search keywords and phrases "
                    "that cover all possible ways this topic might appear in government policy documents. "
                    "Include synonyms, related terms, and official terminology. "
                    "Also include any Malayalam transliterations (Manglish) of the keywords. "
                    "For example, if user asks 'What is the fee?', return: "
                    "'fee charge amount cost payment monthly user fee collection charge waste fee rupees panam masappadi roopa nirakku'. "
                    "Output ONLY the keywords separated by spaces, nothing else.\n\n"
                    f"User message: {last_user_message.content}"
                )
                # 2) Malayalam script translation for matching Malayalam documents
                query_prompt_ml = (
                    "Translate the following user question into Malayalam script (using native Malayalam Unicode characters like അ, ആ, ക, etc.). "
                    "Output ONLY the translated Malayalam text, nothing else. Do not add explanations.\n\n"
                    f"User message: {last_user_message.content}"
                )
                # 3) Direct plain English rephrasing (important when original query is in Malayalam)
                query_prompt_rephrase = (
                    "Rephrase the following user message as a clear, simple English question. "
                    "If it is already in English, just clean it up. "
                    "If it is in Malayalam/Manglish, translate it to plain English. "
                    "Output ONLY the rephrased English question, nothing else.\n\n"
                    f"User message: {last_user_message.content}"
                )

                import asyncio as _asyncio
                en_task = model.ainvoke([HumanMessage(content=query_prompt_en)])
                ml_task = model.ainvoke([HumanMessage(content=query_prompt_ml)])
                rephrase_task = model.ainvoke([HumanMessage(content=query_prompt_rephrase)])
                en_result, ml_result, rephrase_result = await _asyncio.gather(en_task, ml_task, rephrase_task)

                search_query_en = en_result.content.strip(' "\n')
                search_query_ml = ml_result.content.strip(' "\n')
                search_query_rephrase = rephrase_result.content.strip(' "\n')
                print(f"Original Query: {last_user_message.content}")
                print(f"Expanded EN Query: {search_query_en}")
                print(f"Translated ML Query: {search_query_ml}")
                print(f"Rephrased EN Query: {search_query_rephrase}")

                # Search with all queries and merge results (wider top_k for better recall)
                en_chunks = await semantic_search(search_query_en, 8)
                ml_chunks = await semantic_search(search_query_ml, 8)
                rephrase_chunks = await semantic_search(search_query_rephrase, 8)
                # Also search with the original user message directly
                orig_chunks = await semantic_search(last_user_message.content, 5)

                # Merge and deduplicate by chunk id, keeping highest score
                best_scores: dict = {}
                chunk_map: dict = {}
                for chunk in (en_chunks + ml_chunks + rephrase_chunks + orig_chunks):
                    cid = chunk["id"]
                    score = chunk.get("score", 0.0)
                    if cid not in best_scores or score > best_scores[cid]:
                        best_scores[cid] = score
                        chunk_map[cid] = chunk

                # Sort by best score and take top results
                sorted_chunks = sorted(
                    chunk_map.values(),
                    key=lambda c: c.get("score", 0.0),
                    reverse=True,
                )
                relevant_chunks = sorted_chunks[:8]

                # Log retrieved chunks for debugging
                print(f"\n--- RAG Results ({len(relevant_chunks)} chunks) ---")
                for idx, chunk in enumerate(relevant_chunks):
                    print(
                        f"  [{idx+1}] score={chunk.get('score', 0):.4f} "
                        f"src={chunk['source']} "
                        f"text={chunk['text'][:100]}..."
                    )
                print("--- End RAG Results ---\n")

                if relevant_chunks:
                    context_string = (
                        "\n\nGOVERNMENT POLICY CONTEXT (Use this to answer the question):\n"
                        "NOTE: Some context below may be in Malayalam script. You MUST read, understand, and translate it to answer the user's question in their preferred language.\n"
                    )
                    for index, chunk in enumerate(relevant_chunks):
                        context_string += (
                            f'[Source {index + 1}: {chunk["source"]}]\n'
                            f'"{chunk["text"]}"\n\n'
                        )
            except Exception as err:
                print(f"Semantic search failed: {err}")

        # Determine strict language rule
        language = body.language
        if language == "ml-IN":
            lang_rule = "CRITICAL RULE: The user prefers Manglish. You MUST reply ONLY in Manglish (Malayalam language written using English alphabets a-z). NEVER use native Malayalam characters like അ, ആ, ക, ച. EXAMPLES OF MANGLISH: 'Ward 1 il Saturday aanu waste edukkunney.', 'Plastic waste blue binil iduka.' ALWAYS format your answer exactly like these examples using only English letters."
        elif language == "en-US":
            lang_rule = (
                "- YOU MUST REPLY IN PURE ENGLISH. Do NOT use any Malayalam script or Manglish.\n"
                "- IMPORTANT: The policy documents may be written in Malayalam. You MUST translate and use the information from Malayalam documents to answer in English. "
                "Do NOT say 'I don't know' just because the source document is in Malayalam — read it, understand it, and provide the answer in English."
            )
        else:
            lang_rule = "- If the user asks in Malayalam, YOU MUST REPLY IN MANGLISH (using English alphabets)."

        # Construct the message history for LangChain
        system_prompt = (
            "You are EcoMitra, a friendly and helpful AI assistant for the EcoFlow Waste Management Platform in Kerala.\n"
            "You answer citizens' questions about waste disposal rules, recycling, collection schedules, and environmental tips.\n\n"
            "IMPORTANT RULES:\n"
            f"{lang_rule}\n"
            "- Keep answers concise, friendly, and practical.\n"
            "- If you find relevant information in the GOVERNMENT POLICY CONTEXT provided below, "
            'ALWAYS base your answer on it and explicitly mention the Source (e.g., "According to [Source 1]...").\n'
            "- The context may contain text in Malayalam script, Manglish, or English. Regardless of the language of the source, "
            "you MUST extract the relevant information and respond in the user's preferred language.\n"
            "- If the context doesn't contain the answer, clearly state that the information is not available in the uploaded documents. Do NOT invent policies or use general knowledge for policy questions.\n"
            "- If they ask where to throw old medicines, say: "
            '"Old medicines should NOT be thrown in normal bins. Please wrap them securely and hand them over directly '
            'to the Haritha Karma Sena or drop them at the nearest PHC (Public Health Center)."\n'
            f"{context_string}"
        )

        langchain_messages: List[Any] = [SystemMessage(content=system_prompt)]
        for m in body.messages:
            if m.role == "user":
                langchain_messages.append(HumanMessage(content=m.content))
            else:
                langchain_messages.append(AIMessage(content=m.content))

        response = await model.ainvoke(langchain_messages)

        return {"reply": response.content}

    except Exception as e:
        print(f"Chat API Error: {e}")
        return {"error": "Failed to generate response", "details": str(e)}


@router.post("/api/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None)
):
    try:
        contents = await file.read()
        
        from groq import Groq
        client = Groq(api_key=GROQ_API_KEY)
        
        whisper_lang = None
        if language:
            if "ml" in language:
                whisper_lang = "ml"
            elif "en" in language:
                whisper_lang = "en"
                
        transcription = client.audio.transcriptions.create(
            file=(file.filename, contents, file.content_type),
            model="whisper-large-v3",
            response_format="json",
            language=whisper_lang
        )
        
        return {"text": transcription.text}
    except Exception as e:
        print(f"Transcription Error: {e}")
        return {"error": "Failed to transcribe audio", "details": str(e)}
