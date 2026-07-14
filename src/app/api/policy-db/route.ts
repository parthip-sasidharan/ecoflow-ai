import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { PolicyChunk } from '../../../lib/rag';

const DB_PATH = path.join(process.cwd(), 'policy_db.json');

export async function GET() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return NextResponse.json({ documents: [] });
    }

    const data = fs.readFileSync(DB_PATH, 'utf-8');
    const db: PolicyChunk[] = JSON.parse(data);

    // Group by source (filename)
    const docsMap = new Map<string, number>();
    db.forEach(chunk => {
      docsMap.set(chunk.source, (docsMap.get(chunk.source) || 0) + 1);
    });

    const documents = Array.from(docsMap.entries()).map(([filename, chunkCount]) => ({
      filename,
      chunkCount
    }));

    return NextResponse.json({ documents });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
    }
    return NextResponse.json({ success: true, message: 'Knowledge base cleared' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
