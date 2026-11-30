import React from 'react';
import { useParams } from 'react-router-dom';
import { ChatListPane } from '../components/chat/ChatListPane';
import { ConversationThreadPane } from '../components/chat/ConversationThreadPane';
import { DesktopShell } from '../components/layout/DesktopShell';

export const ChatConversation: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();

  return (
    <DesktopShell
      showRightOnMobile
      leftPane={<ChatListPane activeConversationId={chatId} />}
      rightPane={
        chatId ? (
          <ConversationThreadPane conversationId={chatId} mode="direct" />
        ) : null
      }
    />
  );
};
