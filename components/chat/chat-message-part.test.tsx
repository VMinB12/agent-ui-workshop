import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ChatMessagePart } from './chat-message-part'
import { ChatToolPart } from './chat-tool-part'

describe('chat tool messages', () => {
  it('shows a tool while its input is still streaming', () => {
    const markup = renderToStaticMarkup(
      <ChatMessagePart
        isAssistant
        messageId="message"
        part={{ type: 'tool-search', toolCallId: 'call', state: 'input-streaming' }}
      />,
    )

    expect(markup).toContain('search')
    expect(markup).toContain('Pending')
    expect(markup).toContain('data-status="pending"')
    expect(markup).toContain('aria-expanded="false"')
  })

  it('keeps failed tools collapsed by default while showing error status', () => {
    const markup = renderToStaticMarkup(
      <ChatMessagePart
        isAssistant
        messageId="message"
        part={{
          type: 'tool-search',
          toolCallId: 'call',
          state: 'output-error',
          input: {},
          errorText: 'Search failed',
        }}
      />,
    )

    expect(markup).toContain('Error')
    expect(markup).toContain('data-status="error"')
    expect(markup).toContain('aria-expanded="false"')
    expect(markup).not.toContain('Search failed')
  })

  it('shows error details when a failed tool is expanded and omits empty error blocks', () => {
    const withError = renderToStaticMarkup(
      <ChatToolPart
        defaultOpen
        part={{
          type: 'tool-search',
          toolCallId: 'call',
          state: 'output-error',
          input: {},
          errorText: 'Search failed',
        }}
      />,
    )
    const withoutError = renderToStaticMarkup(
      <ChatToolPart
        defaultOpen
        part={{ type: 'tool-search', toolCallId: 'call', state: 'output-error', input: {}, errorText: '' }}
      />,
    )

    expect(withError).toContain('Search failed')
    expect(withError).toContain('data-variant="destructive"')
    expect(withoutError).not.toContain('data-variant="destructive"')
  })
})
