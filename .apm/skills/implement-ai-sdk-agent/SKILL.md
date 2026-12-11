---
name: implement-ai-sdk-agent
description: 'Implement a new TypeScript AI agent using the Vercel AI SDK in this workshop project. Use when adding a TypeScript agent, Next.js chat route, AI SDK tools, or a frontend data panel. Triggers on: "add TypeScript agent", "new AI SDK agent", "implement AI SDK agent", "build a TS agent".'
---

# Implement AI SDK Agent

Add a new TypeScript agent using the Vercel AI SDK (`ToolLoopAgent`) and a Next.js App Router endpoint.

## Reference Files

Read these live files first and follow their conventions instead of inventing new abstractions:

- `lib/arxiv-agent.ts` — reference `ToolLoopAgent` with `writer.write()` and `toModelOutput`
- `app/api/agents/arxiv/route.ts` — reference streaming `POST` route handler
- `lib/chat-types.ts` — `WorkshopDataParts`, `WorkshopDataPart`, and type guards
- `lib/agents.ts` — `AGENT_IDS`, `agentDefinitions`, and `defineAgentDataPanel`
- `components/agent/arxiv-paper-panel.tsx` — reference data panel UI

## Step 1: Agent Module (`lib/<agent-name>-agent.ts`)

Export a factory receiving `writer: UIMessageStreamWriter<WorkshopUIMessage>` and returning a `ToolLoopAgent`:

```ts
import { openai, type OpenAILanguageModelResponsesOptions } from '@ai-sdk/openai'
import { ToolLoopAgent, stepCountIs, tool, type UIMessageStreamWriter } from 'ai'
import { z } from 'zod'

import type { WorkshopUIMessage } from '@/lib/chat-types'

export const createMyAgent = (writer: UIMessageStreamWriter<WorkshopUIMessage>) =>
  new ToolLoopAgent({
    model: openai('gpt-6.1-terra'),
    providerOptions: {
      openai: { reasoningSummary: 'auto' } satisfies OpenAILanguageModelResponsesOptions,
    },
    instructions: '...',
    stopWhen: stepCountIs(6),
    tools: {
      display: tool({
        description: 'Display results in the UI panel.',
        inputSchema: z.object({ query: z.string().min(1).describe('Search query') }),
        execute: async ({ query }) => {
          const data = await fetchData(query)
          writer.write({ type: 'data-my-results', data, transient: true })
          return { summary: `Found ${data.total} results` }
        },
      }),
    },
  })
```

- Use `writer.write({ type: 'data-<key>', data, transient: true })` to push structured data to the side panel.
- Use `toModelOutput` (see `lib/arxiv-agent.ts`) when the raw tool payload is large or binary.

## Step 2: API Route (`app/api/agents/<agent-name>/route.ts`)

Copy `app/api/agents/arxiv/route.ts` and swap `createArxivAgent` for your factory. It reads `{ messages }`, creates a `UIMessageStream<WorkshopUIMessage>`, streams via `agent.stream({ messages: await convertToModelMessages(messages, { tools: agent.tools }) })`, and merges `result.toUIMessageStream({ sendReasoning: true })`.

## Step 3: Data Panel (optional)

1. In `lib/chat-types.ts`: define your data interface, add `'<key>': MyResultData` to `WorkshopDataParts` (matches `type: 'data-<key>'` in `writer.write()`), and export an `isMyResultDataPart` type guard.
2. Create `components/agent/<agent-name>-panel.tsx` using shadcn/ui primitives and `flex flex-col gap-*` layout (no `space-y-*`).

## Step 4: Register in `lib/agents.ts`

1. Add `'<agent-name>'` to `AGENT_IDS` (`AgentId` and `isAgentId` derive from it automatically).
2. Add the entry to `agentDefinitions` with `buildEndpoint: () => '/api/agents/<agent-name>'`.
3. If using a data panel, configure `dataPanel: defineAgentDataPanel<...>({ title, createState, applyDataPart, render })` using `createElement` for `render`.

## Checklist

- [ ] `lib/<agent-name>-agent.ts` exports the `ToolLoopAgent` factory
- [ ] `app/api/agents/<agent-name>/route.ts` exports `POST`
- [ ] `lib/agents.ts` includes `'<agent-name>'` in `AGENT_IDS` and `agentDefinitions`
- [ ] If using a data panel: `WorkshopDataParts` key `<key>` matches `type: 'data-<key>'` in `writer.write()`
- [ ] `npm run typecheck && npm run lint && npm run build` pass
