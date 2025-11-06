# AI Tool Agent Playground

An interactive Next.js demo that showcases an autonomous agent choosing between calculation, weather snapshots, and a lightweight knowledge base. Inspect the reasoning trace, observe tool calls, and iterate on prompts to shape richer workflows.

## ✨ Highlights
- **Traceable orchestration** – Every assistant message comes with a step-by-step breakdown of analysis, tool execution, and responses.
- **Built-in tooling** – Calculator, synthetic weather feed, and curated agent knowledge base demonstrate how to extend the system with real APIs.
- **Suggestion engine** – Context-aware follow-up prompts keep ideation fast.
- **Responsive interface** – Tailwind-powered chat layout optimised for desktop and mobile.

## 🛠 Tech Stack
- [Next.js 16 (App Router)](https://nextjs.org)
- [React 19](https://react.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- Edge API route for the agent runtime

## 🚀 Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` to interact with the agent.

## 🧠 Architecture
```
app/
 ├─ api/agent/route.ts    # Edge route that runs the agent logic
 ├─ layout.tsx            # Global layout and metadata
 └─ page.tsx              # Renders the chat experience
components/
 └─ chat-agent.tsx        # Client component housing the UI & client runtime
lib/
 └─ agent.ts              # Tool selection + execution helpers
```

### Agent Flow
1. **Analyse** the latest user message and select an intent (math, weather, or knowledge).
2. **Execute** the appropriate helper function and capture inputs/outputs as trace steps.
3. **Respond** with a final answer plus actionable suggestions.

Swap out the placeholder tools inside `lib/agent.ts` with production integrations to customise the experience for your organisation.

## ✅ Next Steps
- Replace the mock weather snapshot with a live API.
- Expand the knowledge base or plug in vector search.
- Layer authentication and persistence for user-specific sessions.
