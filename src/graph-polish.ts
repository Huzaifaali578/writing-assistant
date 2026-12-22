import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";
import type { Tone } from "./polish.js";
import { findSimilarExamples } from "./style-memory.js";

const AlternativesSchema = z.object({
  formal: z.string(),
  casual: z.string(),
  professional: z.string(),
  friendly: z.string(),
});

// Shared State passed across all LangGraph nodes
const GraphState = Annotation.Root({
  originalText: Annotation<string>(),
  tone: Annotation<Tone>(),
  styleExamples: Annotation<string[]>(),
  grammarFixes: Annotation<string[]>(),
  draft: Annotation<string>(),
  alternatives: Annotation<z.infer<typeof AlternativesSchema>>(),
  critiqueFeedback: Annotation<string>(),
  approved: Annotation<boolean>(),
  attempts: Annotation<number>(),
});

type State = typeof GraphState.State;

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0.3,
});

// Node 1: Retrieve similar personal style examples from RAG memory
async function retrieveNode(state: State): Promise<Partial<State>> {
  console.log("[Node: retrieve] Searching personal style memory...");
  const matches = await findSimilarExamples(state.originalText, 2);
  const formatted = matches.map(
    (m, i) => `Example ${i + 1} (${m.tone}, score=${m.score.toFixed(2)}): "${m.original}" -> "${m.preferred}"`
  );
  return { styleExamples: formatted };
}

// Node 2: Analyze grammar & clarity issues
async function analyzeNode(state: State): Promise<Partial<State>> {
  console.log("[Node: analyze] Inspecting original text...");
  const AnalysisSchema = z.object({
    grammarFixes: z.array(z.string()).describe("List of grammar, spelling, or clarity issues found"),
  });
  const res = await model.withStructuredOutput(AnalysisSchema).invoke(
    `List the grammar, spelling, or clarity issues in this text:\n\n"${state.originalText}"`
  );
  return { grammarFixes: res.grammarFixes, attempts: 0 };
}

// Node 3: Rewrite using target tone + retrieved style examples + any critique feedback
async function rewriteNode(state: State): Promise<Partial<State>> {
  const attempt = (state.attempts ?? 0) + 1;
  console.log(`[Node: rewrite] Attempt #${attempt} (tone: ${state.tone})...`);

  const RewriteSchema = z.object({
    draft: z.string().describe("The rewritten text in the primary requested tone"),
    alternatives: AlternativesSchema.describe("Variations in formal, casual, professional, and friendly tones"),
  });

  const styleContext =
    state.styleExamples && state.styleExamples.length > 0
      ? `\nMatch the natural phrasing style of these personal examples:\n${state.styleExamples.join("\n")}\n`
      : "";

  const feedbackNote = state.critiqueFeedback
    ? `\nPrevious critique to fix: ${state.critiqueFeedback}`
    : "";

  const res = await model.withStructuredOutput(RewriteSchema).invoke(
    `Rewrite the original text in a ${state.tone} tone, plus provide formal, casual, professional, and friendly variations. Preserve the exact meaning.${styleContext}${feedbackNote}\n\nOriginal:\n"${state.originalText}"`
  );
  return { draft: res.draft, alternatives: res.alternatives, attempts: attempt };
}

// Node 4: Self-critique the draft
async function critiqueNode(state: State): Promise<Partial<State>> {
  console.log("[Node: critique] Checking meaning and naturalness...");
  const CritiqueSchema = z.object({
    approved: z.boolean().describe("True if the draft is natural, grammatically correct, and matches the tone & meaning"),
    feedback: z.string().describe("If not approved, specific suggestion to improve; otherwise 'Looks good'"),
  });

  const res = await model.withStructuredOutput(CritiqueSchema).invoke(
    `Evaluate this rewrite.\nOriginal: "${state.originalText}"\nTarget tone: ${state.tone}\nDraft: "${state.draft}"\n\nIs it natural (not robotic), grammatically correct, and faithful to the original meaning?`
  );
  console.log(`[Node: critique] approved=${res.approved} (${res.feedback})`);
  return { approved: res.approved, critiqueFeedback: res.feedback };
}

function shouldContinue(state: State): "rewrite" | typeof END {
  if (state.approved || state.attempts >= 2) {
    return END;
  }
  return "rewrite";
}

export const polishGraph = new StateGraph(GraphState)
  .addNode("retrieve", retrieveNode)
  .addNode("analyze", analyzeNode)
  .addNode("rewrite", rewriteNode)
  .addNode("critique", critiqueNode)
  .addEdge(START, "retrieve")
  .addEdge("retrieve", "analyze")
  .addEdge("analyze", "rewrite")
  .addEdge("rewrite", "critique")
  .addConditionalEdges("critique", shouldContinue)
  .compile();