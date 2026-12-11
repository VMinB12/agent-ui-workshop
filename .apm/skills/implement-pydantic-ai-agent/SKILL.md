---
name: implement-pydantic-ai-agent
description: 'Implement a new Python AI agent using Pydantic AI and FastAPI in this workshop project. Use when adding a Python agent, Pydantic AI tools, FastAPI chat routes, or a frontend data panel connected to the Python backend. Triggers on: "add Python agent", "new Pydantic AI agent", "implement Pydantic AI agent", "build a Python agent".'
---

# Implement Pydantic AI Agent

Add a new Python agent using Pydantic AI and mount it on the existing FastAPI server.

## Reference Files

Read these live files first and follow their conventions instead of inventing new abstractions:

- `agent/src/agent/agent.py` — reference Pydantic AI agent with `@agent.tool_plain`, `ToolReturn`, and `DataChunk`
- `agent/src/agent/server.py` & `agent/src/agent/chat_router.py` — FastAPI mounting via `create_chat_router`
- `lib/chat-types.ts` — `WorkshopDataParts`, `WorkshopDataPart`, and type guards
- `lib/agents.ts` — `AGENT_IDS`, `CHAT_API_BASE`, `agentDefinitions`, and `defineAgentDataPanel`
- `components/agent/sql-result-panel.tsx` — reference data panel UI

## Step 1: Agent Module (`agent/src/agent/<agent_name>.py`)

Define a module-level `agent` instance and attach tools with `@agent.tool_plain` (or `@agent.tool` when you need `RunContext`):

```python
from __future__ import annotations

import pydantic_ai
from pydantic_ai import RunContext
from pydantic_ai.models.openai import OpenAIResponsesModel, OpenAIResponsesModelSettings
from pydantic_ai.ui.vercel_ai.response_types import DataChunk

agent = pydantic_ai.Agent(
    model=OpenAIResponsesModel(
        model_name='gpt-6.1-terra',
        settings=OpenAIResponsesModelSettings(openai_reasoning_summary='auto'),
    ),
    instructions='You are a helpful assistant...',
)


@agent.tool_plain
def display(query: str) -> pydantic_ai.ToolReturn:
    """Run a query and display the results in the UI panel."""
    try:
        results = fetch_results(query)
    except Exception as error:
        raise pydantic_ai.ModelRetry(f'Query failed: {error}') from error

    return pydantic_ai.ToolReturn(
        return_value='Results displayed to user',
        metadata=[DataChunk(type='data-my-results', data={'items': results})],
    )
```

- Raise `pydantic_ai.ModelRetry(...)` for recoverable tool errors so the model can self-correct.
- `DataChunk(type='data-<key>', data=...)` must use a JSON-serializable `data` dict and match `<key>` in `WorkshopDataParts`.
- Keep `return_value` concise; it is what the model sees, while `metadata` goes to the frontend panel.

## Step 2: Mount on FastAPI (`agent/src/agent/server.py`)

Import your `agent` and mount it with `create_chat_router(agent=my_agent)` under a unique prefix (no changes to `chat_router.py` needed):

```python
app.include_router(create_chat_router(agent=my_agent), prefix='/api/my-agent')
```

## Step 3: Data Panel (optional)

1. In `lib/chat-types.ts`: define your data interface, add `'<key>': MyResultData` to `WorkshopDataParts` (matches `DataChunk(type='data-<key>')`), and export an `isMyResultDataPart` type guard.
2. Create `components/agent/<agent-name>-panel.tsx` using shadcn/ui primitives and `flex flex-col gap-*` layout (no `space-y-*`).

## Step 4: Register in `lib/agents.ts`

1. Add `'<agent-name>'` to `AGENT_IDS` (`AgentId` and `isAgentId` derive from it automatically).
2. Add the entry to `agentDefinitions` pointing at the FastAPI route: `buildEndpoint: () => `${CHAT_API_BASE}/<agent-name>/chat`` (note the trailing `/chat`).
3. If using a data panel, configure `dataPanel: defineAgentDataPanel<...>({ title, createState, applyDataPart, render })` using `createElement` for `render`.

## Checklist

- [ ] `agent/src/agent/<agent_name>.py` defines `agent` with model, instructions, and tools
- [ ] `agent/src/agent/server.py` mounts it with `create_chat_router` and a unique prefix
- [ ] `lib/agents.ts` includes `'<agent-name>'` in `AGENT_IDS` and `agentDefinitions` using `${CHAT_API_BASE}/<agent-name>/chat`
- [ ] If using a data panel: `DataChunk` type `data-<key>` matches `WorkshopDataParts`
- [ ] `npm run typecheck && npm run lint && npm run build` and `npm run test:backend` pass
