"use client";

import { useEffect, useRef, useState } from "react";
import type { AgentResult, AgentStep, ChatMessage } from "@/types/agent";

type MessageRole = "user" | "assistant";

interface ChatItem {
  id: string;
  role: MessageRole;
  content: string;
  steps?: AgentStep[];
  citations?: string[];
  createdAt: number;
}

const introMessage: ChatItem = {
  id: "intro",
  role: "assistant",
  content:
    "I route between calculation, weather snapshots, and a knowledge base to help you prototype agentic workflows. Drop a prompt and I will show the tools I call.",
  steps: [
    {
      kind: "analysis",
      content: "Bootstrapping assistant context and awaiting the first task.",
    },
  ],
  createdAt: Date.now(),
};

function generateId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export function ChatAgent() {
  const [messages, setMessages] = useState<ChatItem[]>([introMessage]);
  const [pending, setPending] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([
    "What would an evaluation plan look like?",
    "Simulate a weather check with contingency steps.",
    "Calculate the ROI of automating support triage.",
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendPrompt = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      return;
    }

    const userMessage: ChatItem = {
      id: generateId(),
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setPending(true);
    setError(null);

    const requestPayload: ChatMessage[] = updatedMessages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: requestPayload }),
      });

      if (!response.ok) {
        throw new Error("Failed to contact the agent service");
      }

      const result = (await response.json()) as AgentResult;
      const assistantMessage: ChatItem = {
        id: generateId(),
        role: "assistant",
        content: result.reply,
        steps: result.steps,
        citations: result.citations,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      if (result.suggestions.length) {
        setSuggestions(result.suggestions);
      }
    } catch (agentError) {
      console.error(agentError);
      setError(
        agentError instanceof Error
          ? agentError.message
          : "Unexpected agent error",
      );
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendPrompt(input);
  };

  const renderSteps = (steps: AgentStep[] | undefined) => {
    if (!steps?.length) return null;
    return (
      <details className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-white/70 p-4 text-sm text-slate-700 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200">
        <summary className="cursor-pointer font-medium text-slate-900 dark:text-slate-100">
          Agent trace
        </summary>
        <ul className="space-y-2 pt-2">
          {steps.map((step, index) => {
            if (step.kind === "analysis") {
              return (
                <li key={`${step.kind}-${index}`} className="leading-relaxed">
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    Analysis:
                  </span>{" "}
                  {step.content}
                </li>
              );
            }
            if (step.kind === "tool") {
              return (
                <li key={`${step.kind}-${index}`} className="leading-relaxed">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {step.tool}:
                  </span>{" "}
                  <span className="text-slate-500 dark:text-slate-300">
                    input → {step.input}
                  </span>
                  <div className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                    {step.output}
                  </div>
                </li>
              );
            }
            return (
              <li key={`${step.kind}-${index}`} className="leading-relaxed">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Response:
                </span>{" "}
                {step.content}
              </li>
            );
          })}
        </ul>
      </details>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/60 px-6 py-6 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.4em] text-slate-400">
            Agentic Toolkit
          </p>
          <h1 className="text-2xl font-semibold text-white md:text-3xl">
            AI Tool Agent Playground
          </h1>
          <p className="max-w-2xl text-sm text-slate-300 md:text-base">
            Prototype how an autonomous AI agent picks tools, reviews outputs, and crafts an answer. Inspect the trace to learn how each decision is made.
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-10">
        <section className="flex flex-1 flex-col gap-4 rounded-3xl border border-white/10 bg-slate-950/60 p-4 shadow-xl backdrop-blur md:p-8">
          <div className="flex-1 space-y-6 overflow-y-auto pr-2 md:pr-4">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xl rounded-2xl border px-5 py-4 text-sm leading-relaxed shadow-lg backdrop-blur transition-colors md:text-base ${
                    message.role === "user"
                      ? "border-blue-500/40 bg-blue-500/20 text-blue-50"
                      : "border-white/10 bg-white/5 text-slate-100"
                  }`}
                >
                  {message.content.split("\n").map((line, index) => (
                    <p key={index} className="pb-1 last:pb-0">
                      {line}
                    </p>
                  ))}
                  {renderSteps(message.steps)}
                  {message.citations && message.citations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {message.citations.map((citation) => (
                        <span
                          key={citation}
                          className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-emerald-200"
                        >
                          {citation}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
            <div ref={scrollRef} />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="relative rounded-2xl border border-white/10 bg-white/5 p-4 shadow-lg backdrop-blur"
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              rows={3}
              placeholder="Ask about workflows, run calculations, or inspect weather snapshots..."
              className="w-full resize-none rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 md:text-base"
            />
            <div className="mt-3 flex items-center justify-end gap-3">
              {pending && (
                <span className="text-xs uppercase tracking-[0.3em] text-slate-400">
                  Orchestrating…
                </span>
              )}
              <button
                type="submit"
                disabled={pending || !input.trim()}
                className="rounded-full bg-blue-500 px-6 py-2 text-sm font-medium text-white shadow-lg transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-blue-500/40"
              >
                {pending ? "Thinking" : "Send"}
              </button>
            </div>
          </form>
        </section>

        <section className="flex flex-wrap gap-3 rounded-2xl border border-white/5 bg-white/5 p-4 backdrop-blur md:p-6">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => void sendPrompt(suggestion)}
              className="rounded-full border border-white/10 bg-slate-900/80 px-4 py-2 text-sm text-slate-200 transition hover:border-blue-500/40 hover:text-white"
            >
              {suggestion}
            </button>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/10 bg-slate-950/60 px-6 py-4 text-center text-xs text-slate-400 backdrop-blur">
        Crafted for rapid experimentation. Swap the placeholder tools with real APIs and wire the agent into your stack.
      </footer>
    </div>
  );
}
