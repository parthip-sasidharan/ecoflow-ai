import { NextResponse } from 'next/server';

const GROQ_API_KEY = process.env.GROQ_API_KEY as string;

export async function POST(req: Request) {
  try {
    const { pickups } = await req.json();

    if (!pickups || pickups.length === 0) {
      return NextResponse.json({ strategy: "No pending pickups. Your route is clear!" });
    }

    // Format pickups for the prompt
    const pickupList = pickups.map((p: any, i: number) => 
      `${i + 1}. Location: ${p.citizenName}'s house, Waste: ${p.category}, Bin: ${p.binColor}, Requested at: ${new Date(p.timestamp).toLocaleTimeString()}`
    ).join('\n');

    const prompt = `You are an AI Route Strategist for the Haritha Karma Sena (Kerala's green army for waste management).
Your job is to look at the list of pending waste pickups and provide a short, actionable strategy for the driver in 2-3 sentences.
Focus on safety (e.g. hazardous or E-waste first), grouping similar items, or time efficiency. Be encouraging. Do not use markdown styling.

Current Pickups:
${pickupList}

Output only the strategy paragraph.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 150
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to generate strategy from Groq: ${errorText}`);
    }

    const data = await response.json();
    const strategy = data.choices[0].message.content.trim();

    return NextResponse.json({ strategy });

  } catch (error: any) {
    console.error('Route Plan Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate route plan', details: error.message },
      { status: 500 }
    );
  }
}
