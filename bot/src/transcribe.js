import OpenAI from 'openai';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function transcreverBase64(base64, ext = 'ogg') {
  const buf = Buffer.from(base64, 'base64');
  const tmpPath = path.join(os.tmpdir(), `wa-${randomUUID()}.${ext}`);
  await fs.promises.writeFile(tmpPath, buf);
  try {
    const resp = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tmpPath),
      model: 'whisper-1',
      language: 'pt',
    });
    return (resp.text || '').trim();
  } finally {
    fs.promises.unlink(tmpPath).catch(() => {});
  }
}
