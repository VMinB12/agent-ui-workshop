'use client'

import { Suspense } from 'react'

import { AgentDataPanel } from '@/components/agent/agent-data-panel'
import { AgentWorkspace } from '@/components/agent/agent-workspace'
import { ChatMessageList } from '@/components/chat/chat-message-list'
import { ChatHeader } from '@/components/chat/chat-header'
import { useChatSession } from '@/hooks/use-chat-session'

const HomeContent = () => {
  const {
    activeAgent,
    activePanelState,
    agentId,
    agents,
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
  } = useChatSession()

  const chatPane = (
    <section className="chat-panel flex h-full min-h-0 flex-col overflow-hidden">
      <ChatMessageList
        error={error}
        lastAssistantMessageId={lastAssistantMessageId}
        messages={messages}
        onStop={stop}
        onSubmit={sendMessage}
        starterSuggestions={activeAgent.starterSuggestions}
        status={status}
      />
    </section>
  )

  return (
    <main className="chat-shell mx-auto flex h-dvh w-full max-w-7xl flex-col overflow-hidden p-4 sm:p-8">
      <ChatHeader
        agents={agents}
        endpoint={endpoint}
        hasMessages={messages.length > 0}
        onAgentSelect={setAgentId}
        onClearChat={clearChat}
        selectedAgentId={agentId}
      />

      <AgentWorkspace
        chatPane={chatPane}
        dataPane={
          activeAgent.dataPanel ? (
            <AgentDataPanel
              activeAgent={activeAgent}
              panelState={activePanelState}
              setPanelState={setActivePanelState}
            />
          ) : null
        }
        hasDataPanel={activeAgent.dataPanel != null}
      />
    </main>
  )
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  )
}
