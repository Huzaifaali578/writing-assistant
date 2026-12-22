import { polishGraph } from "./graph-polish.js";
import { seedDefaultExamples } from "./style-memory.js";

await seedDefaultExamples();

const sample =
  "sir i am not able to join meeting today because my internet not working properly i will check recordings later";

const finalState = await polishGraph.invoke({
  originalText: sample,
  tone: "professional",
  styleExamples: [],
  grammarFixes: [],
  draft: "",
  alternatives: { formal: "", casual: "", professional: "", friendly: "" },
  critiqueFeedback: "",
  approved: false,
  attempts: 0,
});

console.log("\n=== FINAL RESULT ===");
console.log("Attempts:", finalState.attempts);
console.log("Grammar fixes:", finalState.grammarFixes);
console.log("Final polished text:\n", finalState.draft);