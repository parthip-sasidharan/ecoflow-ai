import { NextResponse } from 'next/server';
import { ChatGroq } from "@langchain/groq";
import { SystemMessage, HumanMessage, AIMessage } from "@langchain/core/messages";
import { semanticSearch } from "../../../lib/rag";

const GROQ_API_KEY = process.env.GROQ_API_KEY as string;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const model = new ChatGroq({
      apiKey: GROQ_API_KEY,
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
      maxTokens: 500
    });

    // Extract the latest user question for Semantic Search
    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop();
    let contextString = "";
    
    if (lastUserMessage) {
      try {
        const relevantChunks = await semanticSearch(lastUserMessage.content, 3);
        if (relevantChunks.length > 0) {
          contextString = "\n\nGOVERNMENT POLICY CONTEXT (Use this to answer the question):\n";
          relevantChunks.forEach((c, index) => {
            contextString += `[Source ${index + 1}: ${c.source}]\n"${c.text}"\n\n`;
          });
        }
      } catch (err) {
        console.error("Semantic search failed:", err);
      }
    }

    // Construct the message history for LangChain
    const langchainMessages = [
      new SystemMessage(`You are EcoMitra, a friendly and helpful AI assistant for the EcoFlow Waste Management Platform in Kerala.
You answer citizens' questions about waste disposal rules, recycling, collection schedules, and environmental tips.

IMPORTANT RULES:
- If the user asks in Malayalam, YOU MUST REPLY IN FLUENT MALAYALAM.
- If the user asks in English, reply in English.
- Keep answers concise, friendly, and practical.
- If you find relevant information in the GOVERNMENT POLICY CONTEXT provided below, ALWAYS base your answer on it and explicitly mention the Source (e.g., "According to [Source 1]...").
- If the context doesn't contain the answer, use your general knowledge but don't invent policies.
- If they ask about collection days, say: "Organic waste is collected daily. Plastic and E-Waste are collected every Wednesday by the Haritha Karma Sena."
- If they ask where to throw old medicines, say: "Old medicines should NOT be thrown in normal bins. Please wrap them securely and hand them over directly to the Haritha Karma Sena or drop them at the nearest PHC (Public Health Center)."
${contextString}`),
      ...messages.map((m: any) => 
        m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content)
      )
    ];

    const response = await model.invoke(langchainMessages);

    return NextResponse.json({ reply: response.content });

  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate response', details: error.message },
      { status: 500 }
    );
  }
}
