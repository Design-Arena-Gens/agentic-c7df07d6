export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export type AgentStep =
  | {
      kind: "analysis";
      content: string;
    }
  | {
      kind: "tool";
      tool: string;
      input: string;
      output: string;
    }
  | {
      kind: "response";
      content: string;
    };

export interface AgentResult {
  reply: string;
  steps: AgentStep[];
  suggestions: string[];
  citations: string[];
}
