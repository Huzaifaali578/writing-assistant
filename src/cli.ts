import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { polishGraph } from "./graph-polish.js";
import { TONES, type Tone } from "./polish.js";
import { addStyleExample, seedDefaultExamples } from "./style-memory.js";

async function main(): Promise<void> {
  await seedDefaultExamples();

  const rl = readline.createInterface({ input, output });

  console.log("=== AI Writing Assistant CLI (RAG + LangGraph + LangSmith) ===");
  console.log(`Available tones: ${TONES.join(", ")}`);
  console.log('Type "exit" at any prompt to quit.\n');

  try {
    while (true) {
      const rawText = (await rl.question("Enter text to polish: ")).trim();
      if (!rawText || rawText.toLowerCase() === "exit") {
        break;
      }

      const rawTone = (
        await rl.question(`Primary tone (${TONES.join("/")}) [professional]: `)
      )
        .trim()
        .toLowerCase();

      if (rawTone === "exit") {
        break;
      }

      const tone: Tone = TONES.includes(rawTone as Tone)
        ? (rawTone as Tone)
        : "professional";

      console.log("");
      const result = await polishGraph.invoke({
        originalText: rawText,
        tone,
        styleExamples: [],
        grammarFixes: [],
        draft: "",
        alternatives: { formal: "", casual: "", professional: "", friendly: "" },
        critiqueFeedback: "",
        approved: false,
        attempts: 0,
      });

      console.log("\n--- Grammar & Clarity Fixes ---");
      for (const fix of result.grammarFixes) {
        console.log(` • ${fix}`);
      }

      console.log(`\n--- Primary (${tone}) ---`);
      console.log(result.draft);

      console.log("\n--- All Tone Variations ---");
      console.log(`Formal:       ${result.alternatives.formal}`);
      console.log(`Casual:       ${result.alternatives.casual}`);
      console.log(`Professional: ${result.alternatives.professional}`);
      console.log(`Friendly:     ${result.alternatives.friendly}`);

      const saveAns = (
        await rl.question("\nSave primary rewrite to personal style memory? (y/N): ")
      )
        .trim()
        .toLowerCase();

      if (saveAns === "y" || saveAns === "yes") {
        await addStyleExample(rawText, result.draft, tone);
        console.log("Saved to data/style-memory.json!");
      }

      console.log("\n" + "=".repeat(40) + "\n");
    }
  } finally {
    rl.close();
  }

  console.log("Goodbye!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});