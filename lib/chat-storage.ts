import type { AgentId } from './agents'
import type { WorkshopUIMessage } from './chat-types'

export type StoredChatSession = {
  messages: WorkshopUIMessage[]
  panelState?: unknown
}

export const EMPTY_CHAT_SESSION: StoredChatSession = { messages: [] }

const storageKey = (agentId: AgentId) => `agent-ui-workshop:chat:${agentId}`
const listeners = new Set<() => void>()
const snapshotCache = new Map<AgentId, { raw: string | null; session: StoredChatSession }>()

const notify = () => {
  listeners.forEach((listener) => listener())
}

export const subscribeChatSession = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSessionStorage = (): Storage | null => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export const loadChatSession = (agentId: AgentId): StoredChatSession => {
  const storage = getSessionStorage()
  if (!storage) {
    return EMPTY_CHAT_SESSION
  }

  try {
    const raw = storage.getItem(storageKey(agentId))
    const cached = snapshotCache.get(agentId)
    if (cached && cached.raw === raw) {
      return cached.session
    }

    if (!raw) {
      snapshotCache.set(agentId, { raw: null, session: EMPTY_CHAT_SESSION })
      return EMPTY_CHAT_SESSION
    }

    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      snapshotCache.set(agentId, { raw, session: EMPTY_CHAT_SESSION })
      return EMPTY_CHAT_SESSION
    }

    const record = parsed as Record<string, unknown>
    const messages = Array.isArray(record.messages) ? (record.messages as WorkshopUIMessage[]) : []
    const session: StoredChatSession =
      record.panelState === undefined ? { messages } : { messages, panelState: record.panelState }

    snapshotCache.set(agentId, { raw, session })
    return session
  } catch {
    return EMPTY_CHAT_SESSION
  }
}

export const saveChatSession = (agentId: AgentId, session: StoredChatSession): void => {
  const storage = getSessionStorage()
  if (!storage) {
    return
  }

  try {
    if (session.messages.length === 0 && session.panelState === undefined) {
      if (snapshotCache.get(agentId)?.raw === null && storage.getItem(storageKey(agentId)) === null) {
        return
      }
      storage.removeItem(storageKey(agentId))
      snapshotCache.set(agentId, { raw: null, session: EMPTY_CHAT_SESSION })
      notify()
      return
    }

    const raw = JSON.stringify(session)
    if (snapshotCache.get(agentId)?.raw === raw) {
      return
    }

    storage.setItem(storageKey(agentId), raw)
    snapshotCache.set(agentId, { raw, session })
    notify()
  } catch {
    // Ignore storage quota or privacy-mode errors so chat keeps working.
  }
}

export const clearChatSession = (agentId: AgentId): void => {
  const storage = getSessionStorage()
  if (!storage) {
    return
  }

  try {
    storage.removeItem(storageKey(agentId))
    snapshotCache.set(agentId, { raw: null, session: EMPTY_CHAT_SESSION })
    notify()
  } catch {
    // Ignore storage errors.
  }
}
