import { polishText } from "./polish.js";

const sample =
  "I will send you new document from home, after going home";

const result = await polishText(sample, "professional");

console.log("=== GRAMMAR FIXES ===");
for (const fix of result.grammarFixes) {
  console.log(" -", fix);
}

console.log("\n=== PRIMARY (professional) ===");
console.log(result.rewritten);

console.log("\n=== ALL TONE VARIATIONS ===");
console.log("Formal:      ", result.alternatives.formal);
console.log("Casual:      ", result.alternatives.casual);
console.log("Professional:", result.alternatives.professional);
console.log("Friendly:    ", result.alternatives.friendly);
