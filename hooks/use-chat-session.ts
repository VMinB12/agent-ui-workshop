'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'

import { AGENT_IDS, agentDefinitions, agentList, DEFAULT_AGENT_ID, type AgentId } from '@/lib/agents'
import {
  clearChatSession,
  EMPTY_CHAT_SESSION,
  loadChatSession,
  saveChatSession,
  subscribeChatSession,
} from '@/lib/chat-storage'
import type { WorkshopDataPart, WorkshopUIMessage } from '@/lib/chat-types'

export const useChatSession = () => {
  const [agentId, setAgentIdParam] = useQueryState(
    'agent',
    parseAsStringLiteral(AGENT_IDS).withDefault(DEFAULT_AGENT_ID),
  )
  const hydratedAgentRef = useRef<AgentId | null>(null)

  const activeAgent = agentDefinitions[agentId]
  const activeDataPanel = activeAgent.dataPanel
  const endpoint = activeAgent.buildEndpoint()

  const transport = useMemo(() => new DefaultChatTransport({ api: endpoint }), [endpoint])
  const storedSession = useSyncExternalStore(
    subscribeChatSession,
    () => loadChatSession(agentId),
    () => EMPTY_CHAT_SESSION,
  )

  const updatePanelState = useCallback(
    (dataPart: WorkshopDataPart) => {
      if (!activeDataPanel) {
        return
      }

      const current = loadChatSession(agentId)
      saveChatSession(agentId, {
        ...current,
        panelState: activeDataPanel.applyDataPart(current.panelState ?? activeDataPanel.createState(), dataPart),
      })
    },
    [activeDataPanel, agentId],
  )

  const { messages, sendMessage, setMessages, stop, status, error } = useChat<WorkshopUIMessage>({
    id: agentId,
    transport,
    onData: (dataPart) => updatePanelState(dataPart as WorkshopDataPart),
  })

  // Save runs before restore so an agentId change never overwrites storage with empty initial state.
  useEffect(() => {
    if (hydratedAgentRef.current !== agentId || status !== 'ready') {
      return
    }

    const current = loadChatSession(agentId)
    saveChatSession(agentId, {
      ...current,
      messages,
    })
  }, [agentId, messages, status])

  useEffect(() => {
    hydratedAgentRef.current = agentId
    setMessages(loadChatSession(agentId).messages)

    return () => {
      hydratedAgentRef.current = null
    }
  }, [agentId, setMessages])

  const lastAssistantMessageId = messages.findLast((message) => message.role !== 'user')?.id ?? null

  const activePanelState = useMemo(
    () => (activeDataPanel ? (storedSession.panelState ?? activeDataPanel.createState()) : null),
    [activeDataPanel, storedSession.panelState],
  )

  const setActivePanelState = useCallback(
    (updater: (state: unknown) => unknown) => {
      if (!activeDataPanel) {
        return
      }

      const current = loadChatSession(agentId)
      saveChatSession(agentId, {
        ...current,
        panelState: updater(current.panelState ?? activeDataPanel.createState()),
      })
    },
    [activeDataPanel, agentId],
  )

  const setAgentId = useCallback(
    (nextAgentId: AgentId) => {
      void setAgentIdParam(nextAgentId, { history: 'push' })
    },
    [setAgentIdParam],
  )

  const clearChat = useCallback(() => {
    void stop()
    setMessages([])
    clearChatSession(agentId)
  }, [agentId, setMessages, stop])

  return {
    activeAgent,
    agentId,
    agents: agentList,
    activePanelState,
    clearChat,
    endpoint,
    error,
    lastAssistantMessageId,
    messages,
    sendMessage,
    setActivePanelState,
    setAgentId,
    status,
    stop,
  }
}
