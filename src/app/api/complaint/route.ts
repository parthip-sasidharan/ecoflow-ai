import { NextResponse } from 'next/server';
import { ChatGroq } from "@langchain/groq";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

const GROQ_API_KEY = process.env.GROQ_API_KEY as string;

export async function POST(req: Request) {
  try {
    const { complaint, citizenName } = await req.json();

    const model = new ChatGroq({
      apiKey: GROQ_API_KEY,
      model: "llama-3.1-8b-instant",
      temperature: 0.1, 
    });

    const prompt = PromptTemplate.fromTemplate(`
      You are the EcoFlow Complaint Intelligence AI for a Kerala Panchayat.
      Analyze the following complaint submitted by a citizen named {name}.
      The complaint might be in English or Malayalam.
      
      Complaint: "{complaint}"

      You MUST respond ONLY with a raw JSON object with the following exact keys:
      - "category": (string) e.g. "Illegal Dumping", "Missed Pickup", "Overflowing Bin"
      - "priority": (string) MUST BE EXACTLY "High", "Medium", or "Low"
      - "department": (string) e.g. "Health Department", "Haritha Karma Sena"
      - "ai_summary": (string) A 1-sentence summary of the issue translated to English.

      Return ONLY the JSON. Do not include markdown \`\`\`json blocks, and do not include any other text.
    `);

    const chain = prompt.pipe(model).pipe(new StringOutputParser());

    const resultString = await chain.invoke({
      name: citizenName || "Citizen",
      complaint: complaint,
    });

    // Clean up the string just in case Llama adds backticks
    let cleaned = resultString.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const result = JSON.parse(cleaned);

    return NextResponse.json({ result });

  } catch (error: any) {
    console.error('Complaint API Error:', error);
    return NextResponse.json(
      { error: 'Failed to process complaint', details: error.message },
      { status: 500 }
    );
  }
}
