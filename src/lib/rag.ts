import fs from 'fs';
import path from 'path';
import { HfInference } from "@huggingface/inference";

const HF_TOKEN = process.env.HF_TOKEN as string;
const hf = new HfInference(HF_TOKEN);

const DB_PATH = path.join(process.cwd(), 'policy_db.json');

export interface PolicyChunk {
  id: string;
  text: string;
  source: string;
  vector: number[];
}

// Cosine Similarity between two vectors
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Custom simple text splitter
function splitTextIntoChunks(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + chunkSize));
    i += chunkSize - overlap;
  }
  return chunks;
}

// Process a document, split into chunks, embed, and save to simple JSON vector DB
export async function ingestDocument(text: string, filename: string) {
  // 1. Split text into manageable chunks
  const stringChunks = splitTextIntoChunks(text, 500, 50);

  // 2. Generate Embeddings using Hugging Face (BAAI/bge-small-en-v1.5)
  console.log(`Generating embeddings for ${stringChunks.length} chunks...`);
  const response = await hf.featureExtraction({
    model: "BAAI/bge-small-en-v1.5",
    inputs: stringChunks,
  });

  const embeddings = response as number[][];

  // 3. Create Vector DB objects
  const newRecords: PolicyChunk[] = stringChunks.map((chunkText, i) => ({
    id: `${filename}_${i}_${Date.now()}`,
    text: chunkText,
    source: filename,
    vector: embeddings[i],
  }));

  // 4. Save to JSON Vector Store
  let existingDb: PolicyChunk[] = [];
  if (fs.existsSync(DB_PATH)) {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    existingDb = JSON.parse(data);
  }
  
  const updatedDb = [...existingDb, ...newRecords];
  fs.writeFileSync(DB_PATH, JSON.stringify(updatedDb, null, 2));
  
  return newRecords.length;
}

// Perform Semantic Search on our custom JSON Vector DB
export async function semanticSearch(query: string, topK: number = 3): Promise<PolicyChunk[]> {
  if (!fs.existsSync(DB_PATH)) return [];

  // Generate embedding for the query with retry for transient network errors
  let response;
  let retries = 3;
  while (retries > 0) {
    try {
      response = await hf.featureExtraction({
        model: "BAAI/bge-small-en-v1.5",
        inputs: [query],
      }) as number[][];
      break;
    } catch (error: any) {
      console.warn(`HF API Error during search. Retries left: ${retries - 1}`, error.message);
      retries--;
      if (retries === 0) throw error;
      await new Promise(res => setTimeout(res, 1000));
    }
  }
  const queryEmbedding = response![0];

  // 2. Load the DB
  const db: PolicyChunk[] = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));

  // 3. Calculate similarity for each chunk
  const scoredChunks = db.map(chunk => ({
    ...chunk,
    score: cosineSimilarity(queryEmbedding, chunk.vector)
  }));

  // 4. Sort by highest score (closest meaning) and return top K
  scoredChunks.sort((a, b) => b.score - a.score);
  return scoredChunks.slice(0, topK);
}
