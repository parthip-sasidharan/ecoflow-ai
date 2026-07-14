import { NextResponse } from 'next/server';
import { ChatGroq } from "@langchain/groq";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

const GROQ_API_KEY = process.env.GROQ_API_KEY as string;

export async function POST(req: Request) {
  try {
    const { stats, categories } = await req.json();

    // 1. Initialize the LangChain Chat Model for Groq
    const model = new ChatGroq({
      apiKey: GROQ_API_KEY,
      model: "llama-3.1-8b-instant",
      temperature: 0.5,
      maxTokens: 150
    });

    // 2. Create a LangChain Prompt Template
    const prompt = PromptTemplate.fromTemplate(`You are the Chief AI Data Analyst for EcoFlow AI, a waste management platform used by Panchayats in Kerala.
You have been asked to generate a quick, predictive "AI Report" for the Panchayat Admin based on today's real-time data.

Current Data:
- Total Pickup Requests: {totalPickups}
- Completed Pickups: {completedPickups}
- Pending Pickups: {pendingPickups}
- Registered Citizens: {totalCitizens}
- Waste Distribution: {wasteDistribution}

Provide a very concise, professional 2-3 sentence analysis. 
Highlight the most prominent waste type and give a short recommendation. 
Do not use markdown formatting like bold or asterisks. Make it read like a direct alert.`);

    // 3. Build the LangChain Pipeline (Prompt -> Model -> String Parser)
    const chain = prompt.pipe(model).pipe(new StringOutputParser());

    // 4. Invoke the chain with dynamic variables
    const report = await chain.invoke({
      totalPickups: stats.totalPickups.toString(),
      completedPickups: stats.completedPickups.toString(),
      pendingPickups: stats.pendingPickups.toString(),
      totalCitizens: stats.totalCitizens.toString(),
      wasteDistribution: categories.map((c: any) => `${c.name} (${c.value})`).join(', ')
    });

    return NextResponse.json({ report });

  } catch (error: any) {
    console.error('Admin Report Error (LangChain):', error);
    return NextResponse.json(
      { error: 'Failed to generate admin report via LangChain', details: error.message },
      { status: 500 }
    );
  }
}
