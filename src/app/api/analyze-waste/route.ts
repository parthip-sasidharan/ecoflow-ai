import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { imageBase64 } = await request.json();

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    let fullDataUrl = imageBase64;
    // If it doesn't have the data prefix, assume jpeg
    if (!imageBase64.startsWith('data:')) {
      fullDataUrl = `data:image/jpeg;base64,${imageBase64}`;
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Groq API Key not configured' }, { status: 500 });
    }

    const url = 'https://api.groq.com/openai/v1/chat/completions';
    
    const requestBody = {
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are an expert Intelligent Waste Management AI for the EcoFlow AI platform.
Analyze this image and identify the waste. 
IMPORTANT: Inspect if the waste is properly prepared for disposal. (e.g., a plastic bottle containing water is bad, food waste inside a plastic cover is bad, batteries mixed with household waste is hazardous).
If the image does NOT contain waste (e.g. it is a person's face, a dog, a landscape), you MUST respond with category "Not Waste".

Respond ONLY with a valid JSON object matching this structure exactly:
{
  "category": "Plastic Waste" | "Paper" | "Cardboard" | "Glass" | "Metal" | "Bio Waste" | "Food Waste" | "Garden Waste" | "E-Waste" | "Hazardous Waste" | "Medical Waste" | "Mixed Waste" | "Not Waste",
  "confidence": 98,
  "binColor": "Blue Bin" | "Green Bin" | "Red Bin" | "Yellow Bin" | "Black Bin" | "None",
  "recyclable": true | false,
  "instructions": "Remove bottle cap. Empty remaining liquid. Flatten bottle before disposal.",
  "warning": "Liquid detected inside the bottle. Please empty it." // Include this ONLY if there is a segregation issue or hazard. Otherwise omit.
}
Do not use markdown code blocks like \`\`\`json, just return the raw JSON text.`
            },
            {
              type: "image_url",
              image_url: {
                url: fullDataUrl
              }
            }
          ]
        }
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Groq API Error Response:", errorText);
      throw new Error(`API returned ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const aiText = data.choices?.[0]?.message?.content || '{}';
    
    let result;
    try {
      const cleanJson = aiText.replace(/```json\n?|\n?```/g, '').trim();
      result = JSON.parse(cleanJson);
    } catch (e) {
      console.error("Failed to parse Groq response:", aiText);
      return NextResponse.json({ error: 'AI failed to analyze the image correctly' }, { status: 500 });
    }

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('Error analyzing waste:', error.message);
    return NextResponse.json({ error: 'AI Analysis Failed. Please check Groq API Key.' }, { status: 500 });
  }
}
