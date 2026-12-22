import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { z } from "zod";

export const TONES = ["formal", "casual", "professional", "friendly", "concise"] as const;
export type Tone = (typeof TONES)[number];

export const PolishResultSchema = z.object({
  grammarFixes: z
    .array(z.string())
    .describe("Short bullet points explaining grammar, spelling, or clarity fixes"),
  rewritten: z
    .string()
    .describe("The polished, grammatically correct text in the requested primary tone"),
  alternatives: z.object({
    formal: z.string().describe("Formal version suitable for executives or official emails"),
    casual: z.string().describe("Relaxed, everyday conversational version"),
    professional: z.string().describe("Clear, polite workplace version"),
    friendly: z.string().describe("Warm, approachable version"),
  }),
});

export type PolishResult = z.infer<typeof PolishResultSchema>;

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0.3,
});

const structuredModel = model.withStructuredOutput(PolishResultSchema);

const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    "You are an expert English editor. Preserve the user's exact meaning while fixing grammar, spelling, and phrasing. Never add facts that were not in the original text.",
  ],
  [
    "human",
    "Primary requested tone: {tone}\n\nOriginal text:\n{text}",
  ],
]);

const chain = prompt.pipe(structuredModel);

export async function polishText(text: string, tone: Tone = "professional"): Promise<PolishResult> {
  return chain.invoke({ text, tone });
}
