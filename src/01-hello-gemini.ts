import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0.3,
});

const roughSentence =
  "i am not getting feel while reading this options what can i do";

const response = await model.invoke(
  `Fix the grammar and rewrite this in a professional tone:\n\n"${roughSentence}"`
);

console.log("Original:", roughSentence);
console.log("\nGemini reply:\n", response.content);
