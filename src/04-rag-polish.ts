import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { findSimilarExamples, seedDefaultExamples } from "./style-memory.js";

await seedDefaultExamples();

const input =
  "can you plaee explain me what you have done till now?";
const targetTone = "professional";

console.log("[RAG] Searching personal style memory...");
const matches = await findSimilarExamples(input, 2);

console.log("\n=== RETRIEVED STYLE EXAMPLES ===");
for (const m of matches) {
  console.log(`(score=${m.score.toFixed(3)}, tone=${m.tone})`);
  console.log(`  Original:  ${m.original}`);
  console.log(`  Preferred: ${m.preferred}`);
}

const examplesBlock = matches
  .map((m, idx) => `Example ${idx + 1} (${m.tone}):\nRough: "${m.original}"\nPreferred: "${m.preferred}"`)
  .join("\n\n");

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0.3,
});

const OutputSchema = z.object({
  rewritten: z.string(),
  grammarFixes: z.array(z.string()),
});

const result = await model.withStructuredOutput(OutputSchema).invoke(
  `Rewrite the user's text in a ${targetTone} tone, matching the concise, natural phrasing of these personal style examples:\n\n${examplesBlock}\n\nUser text:\n"${input}"`
);

console.log("\n=== RAG-POLISHED RESULT ===");
console.log("Grammar fixes:", result.grammarFixes);
console.log("Rewritten:\n", result.rewritten);