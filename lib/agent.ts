import type { AgentResult, AgentStep, ChatMessage } from "@/types/agent";

interface KnowledgeBaseEntry {
  id: string;
  title: string;
  summary: string;
  content: string;
  tags: string[];
}

const knowledgeBase: KnowledgeBaseEntry[] = [
  {
    id: "agent-architecture",
    title: "Designing Tool-Using AI Agents",
    summary:
      "Break down problems into perception, planning, tool execution, and reflection for reliable agents.",
    content:
      "A robust tool-using agent observes input, plans a strategy, selects the right tools, executes them sequentially, and reflects on outputs before responding. Prioritise deterministic tools with clear contracts and capture intermediate steps so humans can audit decisions.",
    tags: ["architecture", "planning", "tools"],
  },
  {
    id: "evaluation-loop",
    title: "Evaluating Agent Reliability",
    summary:
      "Track success metrics across benchmarks, fast unit evaluations, and human-in-the-loop review.",
    content:
      "Agent reliability improves when you monitor automated regression suites, scenario-based evaluations, and ad-hoc human feedback. Build dashboards that surface tool errors, latency, and hallucination hotspots.",
    tags: ["evaluation", "metrics", "quality"],
  },
  {
    id: "integration-patterns",
    title: "Integrating Agents with Web Apps",
    summary:
      "Expose agent capabilities through clear UI affordances, progressive disclosure, and realtime feedback.",
    content:
      "Great agent experiences provide guided entry points like templates, visualise intermediate reasoning, and offer guardrails such as undo, confirmations, and analytics. Keep human override pathways obvious.",
    tags: ["ui", "ux", "integration"],
  },
];

const weatherSnapshots: Record<
  string,
  { temperatureC: number; condition: string; humidity: number; windKph: number }
> = {
  "san francisco": { temperatureC: 17, condition: "Coastal fog with sunny breaks", humidity: 72, windKph: 14 },
  london: { temperatureC: 12, condition: "Light rain showers", humidity: 81, windKph: 22 },
  tokyo: { temperatureC: 23, condition: "Humid with scattered clouds", humidity: 68, windKph: 10 },
  berlin: { temperatureC: 16, condition: "Crisp with clear skies", humidity: 54, windKph: 18 },
};

const defaultSuggestions = [
  "How could this agent connect to my data sources?",
  "Ask for a workflow blueprint with tool calls.",
  "Request an evaluation checklist for a new feature.",
];

function isMathQuery(query: string): boolean {
  const mathPattern = /[-+*/%^=]/;
  const digitPattern = /\d/;
  return mathPattern.test(query) && digitPattern.test(query);
}

function sanitizeMath(expression: string): string | null {
  const allowed = /^[0-9+\-*/%^().\s]+$/;
  if (!allowed.test(expression)) {
    return null;
  }
  return expression;
}

function evaluateMath(expression: string): string {
  try {
    const sanitized = sanitizeMath(expression);
    if (!sanitized) {
      return "I can only evaluate numeric expressions using +, -, *, /, %, ^, and parentheses.";
    }

    const value = Function(`"use strict"; return (${sanitized})`)();
    if (Number.isFinite(value)) {
      return Number(value.toFixed(6)).toString();
    }
    return "The result is not a finite number.";
  } catch {
    return "I couldn't evaluate that expression.";
  }
}

function detectCity(query: string): string | null {
  const lower = query.toLowerCase();
  return (
    Object.keys(weatherSnapshots).find((city) => lower.includes(city)) ?? null
  );
}

function buildWeatherReport(city: string) {
  const snapshot = weatherSnapshots[city];
  if (!snapshot) {
    return {
      summary: `I don't have a live feed for ${city}, but you can plug in a weather API to extend this agent.`,
      citation: `Weather data placeholder for ${city}`,
    };
  }

  const { temperatureC, condition, humidity, windKph } = snapshot;
  return {
    summary: `Current weather in ${titleCase(city)}: ${condition}. Temperature ${temperatureC}°C with ${humidity}% humidity and ${windKph} km/h wind.`,
    citation: `Local model snapshot for ${titleCase(city)}`,
  };
}

function tokenize(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function searchKnowledge(query: string) {
  const tokens = tokenize(query);
  if (!tokens.length) {
    return [] as { entry: KnowledgeBaseEntry; score: number }[];
  }

  return knowledgeBase
    .map((entry) => {
      const haystack = `${entry.summary.toLowerCase()} ${entry.content.toLowerCase()} ${entry.tags.join(" ")}`;
      const score = tokens.reduce((count, token) => {
        if (haystack.includes(token)) {
          return count + (entry.summary.toLowerCase().includes(token) ? 3 : 1);
        }
        return count;
      }, 0);
      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

function titleCase(value: string) {
  return value
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function craftSuggestions(intent: "math" | "weather" | "knowledge"): string[] {
  switch (intent) {
    case "math":
      return [
        "Ask for a step-by-step derivation.",
        "Combine the calculator with planning guidance.",
        defaultSuggestions[0],
      ];
    case "weather":
      return [
        "Chain the weather check with scheduling advice.",
        "Request a reminder workflow for severe conditions.",
        defaultSuggestions[2],
      ];
    default:
      return defaultSuggestions;
  }
}

export async function runAgent(messages: ChatMessage[]): Promise<AgentResult> {
  const lastUserMessage = [...messages]
    .reverse()
    .find((message) => message.role === "user");

  if (!lastUserMessage) {
    return {
      reply: "Share a goal or question and I'll route tools to help.",
      steps: [
        {
          kind: "analysis",
          content: "No user message detected; prompting for input.",
        },
      ],
      suggestions: defaultSuggestions,
      citations: [],
    };
  }

  const query = lastUserMessage.content.trim();
  const steps: AgentStep[] = [];
  steps.push({
    kind: "analysis",
    content: `Parsing the request "${query}" to choose supporting tools.`,
  });

  const lower = query.toLowerCase();

  if (isMathQuery(lower)) {
    const result = evaluateMath(query);
    steps.push({
      kind: "tool",
      tool: "Calculator",
      input: query,
      output: result,
    });

    const reply = result.startsWith("I ")
      ? result
      : `The evaluated result is ${result}. Let me know if you'd like a breakdown or to blend it with planning guidance.`;

    steps.push({
      kind: "response",
      content: reply,
    });

    return {
      reply,
      steps,
      suggestions: craftSuggestions("math"),
      citations: [],
    };
  }

  if (lower.includes("weather")) {
    const city = detectCity(lower) ?? "your location";
    const report = buildWeatherReport(city);
    steps.push({
      kind: "tool",
      tool: "Weather Snapshot",
      input: city,
      output: report.summary,
    });

    const reply = `${report.summary}\n\nExtend this agent with a live weather API for production readiness.`;
    steps.push({
      kind: "response",
      content: reply,
    });

    return {
      reply,
      steps,
      suggestions: craftSuggestions("weather"),
      citations: [report.citation],
    };
  }

  const knowledgeHits = searchKnowledge(query);
  if (knowledgeHits.length) {
    const topSummaries = knowledgeHits.map(({ entry }) => `• ${entry.title}: ${entry.summary}`);

    steps.push({
      kind: "tool",
      tool: "Knowledge Base",
      input: query,
      output: topSummaries.join("\n"),
    });

    const reply = `Here is what I found:\n\n${topSummaries.join("\n")}\n\nI can help you turn these insights into concrete workflows or evaluations.`;
    steps.push({
      kind: "response",
      content: reply,
    });

    return {
      reply,
      steps,
      suggestions: craftSuggestions("knowledge"),
      citations: knowledgeHits.map(({ entry }) => entry.title),
    };
  }

  const fallback = `I didn't find a predefined tool for that yet, but we can design one together. Describe the workflow, data sources, and success criteria you're targeting.`;
  steps.push({
    kind: "response",
    content: fallback,
  });

  return {
    reply: fallback,
    steps,
    suggestions: defaultSuggestions,
    citations: [],
  };
}
