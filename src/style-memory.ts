import "dotenv/config";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import type { Tone } from "./polish.js";

export interface StyleEntry {
  original: string;
  preferred: string;
  tone: Tone;
  vector: number[];
}

const DATA_FILE = path.resolve("data", "style-memory.json");

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
});

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

async function loadEntries(): Promise<StyleEntry[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    return JSON.parse(raw) as StyleEntry[];
  } catch {
    return [];
  }
}

async function saveEntries(entries: StyleEntry[]): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(entries, null, 2), "utf-8");
}

export async function addStyleExample(
  original: string,
  preferred: string,
  tone: Tone
): Promise<void> {
  const entries = await loadEntries();
  const vector = await embeddings.embedQuery(original);
  entries.push({ original, preferred, tone, vector });
  await saveEntries(entries);
}

export async function findSimilarExamples(
  query: string,
  topK = 2
): Promise<Array<StyleEntry & { score: number }>> {
  const entries = await loadEntries();
  if (entries.length === 0) return [];

  const queryVec = await embeddings.embedQuery(query);
  return entries
    .map((entry) => ({
      ...entry,
      score: cosineSimilarity(queryVec, entry.vector),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function seedDefaultExamples(): Promise<void> {
  const existing = await loadEntries();
  if (existing.length > 0) return;

  console.log("[RAG] Seeding initial personal style examples...");
  const seeds: Array<{ original: string; preferred: string; tone: Tone }> = [
    {
      original: "i have done the task please check and tell me",
      preferred: "I've completed this task — please review it and let me know if anything needs adjustment.",
      tone: "professional",
    },
    {
      original: "my internet not working so i cant join call",
      preferred: "My internet connection is unstable right now, so I won't be able to join the call. I'll catch up on the notes afterward.",
      tone: "professional",
    },
    {
      original: "can we discuss this tomorrow i am busy today",
      preferred: "Could we catch up on this tomorrow? My schedule is packed today.",
      tone: "friendly",
    },
    {
      original: "there is some bug in production we are checking",
      preferred: "We're investigating an issue in production and will share an update shortly.",
      tone: "concise",
    },
  ];

  for (const s of seeds) {
    await addStyleExample(s.original, s.preferred, s.tone);
  }
}