import { NextRequest, NextResponse } from "next/server";
import { runAgent } from "@/lib/agent";
import type { ChatMessage } from "@/types/agent";

export const runtime = "edge";

function normalizeMessages(payload: unknown): ChatMessage[] {
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload
    .map((item) => {
      if (
        item &&
        typeof item === "object" &&
        "role" in item &&
        "content" in item &&
        typeof item.role === "string" &&
        typeof item.content === "string"
      ) {
        const role = item.role.toLowerCase();
        if (role === "user" || role === "assistant" || role === "system") {
          return { role, content: item.content } satisfies ChatMessage;
        }
      }
      return null;
    })
    .filter((message): message is ChatMessage => message !== null);
}

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();
    const normalized = normalizeMessages(messages);
    const result = await runAgent(normalized);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message:
          "The agent encountered an unexpected error. Please retry with a different prompt.",
      },
      { status: 500 },
    );
  }
}
