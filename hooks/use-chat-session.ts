'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { useCallback, useMemo, useState } from 'react'

import { AGENT_IDS, agentDefinitions, agentList, DEFAULT_AGENT_ID, type AgentId } from '@/lib/agents'
import type { WorkshopDataPart, WorkshopUIMessage } from '@/lib/chat-types'

export const useChatSession = () => {
  const [agentId, setAgentIdParam] = useQueryState(
    'agent',
    parseAsStringLiteral(AGENT_IDS).withDefault(DEFAULT_AGENT_ID),
  )
  const [panelStateByAgent, setPanelStateByAgent] = useState<Partial<Record<AgentId, unknown>>>({})

  const activeAgent = agentDefinitions[agentId]
  const activeDataPanel = activeAgent.dataPanel
  const endpoint = activeAgent.buildEndpoint()

  const transport = useMemo(() => new DefaultChatTransport({ api: endpoint }), [endpoint])

  const updatePanelState = useCallback(
    (dataPart: WorkshopDataPart) => {
      if (!activeDataPanel) {
        return
      }

      setPanelStateByAgent((currentPanelState) => ({
        ...currentPanelState,
        [agentId]: activeDataPanel.applyDataPart(
          currentPanelState[agentId] ?? activeDataPanel.createState(),
          dataPart,
        ),
      }))
    },
    [activeDataPanel, agentId],
  )

  const { messages, sendMessage, stop, status, error } = useChat<WorkshopUIMessage>({
    id: agentId,
    transport,
    onData: (dataPart) => updatePanelState(dataPart as WorkshopDataPart),
  })

  const lastAssistantMessageId = messages.findLast((message) => message.role !== 'user')?.id ?? null

  const activePanelState = useMemo(
    () => (activeDataPanel ? (panelStateByAgent[agentId] ?? activeDataPanel.createState()) : null),
    [activeDataPanel, agentId, panelStateByAgent],
  )

  const setActivePanelState = useCallback(
    (updater: (state: unknown) => unknown) => {
      if (!activeDataPanel) {
        return
      }

      setPanelStateByAgent((currentPanelState) => ({
        ...currentPanelState,
        [agentId]: updater(currentPanelState[agentId] ?? activeDataPanel.createState()),
      }))
    },
    [activeDataPanel, agentId],
  )

  const setAgentId = useCallback(
    (nextAgentId: AgentId) => {
      void setAgentIdParam(nextAgentId, { history: 'push' })
    },
    [setAgentIdParam],
  )

  return {
    activeAgent,
    agentId,
    agents: agentList,
    activePanelState,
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
