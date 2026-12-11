import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearChatSession, loadChatSession, saveChatSession } from './chat-storage'
import type { WorkshopUIMessage } from './chat-types'

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key)
    },
    setItem: (key, value) => {
      store.set(key, value)
    },
  }
}

describe('chat sessionStorage helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { sessionStorage: createMemoryStorage() })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('saves, loads, and clears messages and panel state per agent', () => {
    const messages: WorkshopUIMessage[] = [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Hi' }] }]

    saveChatSession('sql', { messages, panelState: { sql: 'SELECT 1' } })

    expect(loadChatSession('sql')).toEqual({ messages, panelState: { sql: 'SELECT 1' } })
    expect(loadChatSession('arxiv')).toEqual({ messages: [] })

    clearChatSession('sql')
    expect(loadChatSession('sql')).toEqual({ messages: [] })
  })

  it('returns an empty session when stored JSON is invalid', () => {
    window.sessionStorage.setItem('agent-ui-workshop:chat:sql', '{bad json')

    expect(loadChatSession('sql')).toEqual({ messages: [] })
  })
})
