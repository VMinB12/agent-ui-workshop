import type { UIMessage } from 'ai'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { groupMessageParts } from './chat-message-parts'
import { ChatTrace } from './chat-trace'

describe('groupMessageParts', () => {
  it('groups consecutive reasoning and tool parts into one trace run separated by text', () => {
    const message: UIMessage = {
      id: 'm1',
      role: 'assistant',
      parts: [
        { type: 'reasoning', text: 'First thought', state: 'done' },
        { type: 'tool-search', toolCallId: 'c1', state: 'output-available', input: {}, output: 'ok' },
        { type: 'text', text: 'Answer' },
      ],
    }

    const runs = groupMessageParts(message)

    expect(runs).toHaveLength(2)
    expect(runs[0]?.type).toBe('trace')
    if (runs[0]?.type === 'trace') {
      expect(runs[0].parts).toHaveLength(2)
    }
    expect(runs[1]).toMatchObject({ type: 'text', text: 'Answer' })
  })
})

describe('ChatTrace', () => {
  it('renders reasoning and streaming tool calls together inside one trace', () => {
    const markup = renderToStaticMarkup(
      <ChatTrace
        isStreaming
        parts={[
          { type: 'reasoning', text: 'Checking index', state: 'streaming' },
          { type: 'tool-search', toolCallId: 'call', state: 'input-streaming' },
        ]}
      />,
    )

    expect(markup).toContain('Thinking')
    expect(markup).toContain('Checking index')
    expect(markup).toContain('search')
    expect(markup).toContain('Pending')
    expect(markup).toContain('data-status="pending"')
  })

  it('keeps failed tools collapsed by default while showing error status', () => {
    const markup = renderToStaticMarkup(
      <ChatTrace
        parts={[
          {
            type: 'tool-search',
            toolCallId: 'call',
            state: 'output-error',
            input: {},
            errorText: 'Search failed',
          },
        ]}
      />,
    )

    expect(markup).toContain('Error')
    expect(markup).toContain('data-status="error"')
    expect(markup).toContain('aria-expanded="false"')
    expect(markup).not.toContain('Search failed')
  })

  it('shows error details when a failed tool is expanded and omits empty error blocks', () => {
    const withError = renderToStaticMarkup(
      <ChatTrace
        defaultToolOpen
        parts={[
          {
            type: 'tool-search',
            toolCallId: 'call',
            state: 'output-error',
            input: {},
            errorText: 'Search failed',
          },
        ]}
      />,
    )
    const withoutError = renderToStaticMarkup(
      <ChatTrace
        defaultToolOpen
        parts={[{ type: 'tool-search', toolCallId: 'call', state: 'output-error', input: {}, errorText: '' }]}
      />,
    )

    expect(withError).toContain('Search failed')
    expect(withError).toContain('data-variant="destructive"')
    expect(withoutError).not.toContain('data-variant="destructive"')
  })
})
