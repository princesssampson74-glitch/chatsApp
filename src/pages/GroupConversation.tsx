import React from 'react';
import { useParams } from 'react-router-dom';
import { ChatListPane } from '../components/chat/ChatListPane';
import { ConversationThreadPane } from '../components/chat/ConversationThreadPane';
import { DesktopShell } from '../components/layout/DesktopShell';

export const GroupConversation: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();

  return (
    <DesktopShell
      showRightOnMobile
      leftPane={<ChatListPane activeConversationId={groupId} />}
      rightPane={
        groupId ? (
          <ConversationThreadPane conversationId={groupId} mode="group" />
        ) : null
      }
    />
  );
};
