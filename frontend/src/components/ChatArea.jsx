import React, { useRef, useEffect, useState } from 'react';
import ChatHeader from './ChatHeader';
import MessageItem from './MessageItem';
import MessageInput from './MessageInput';
import { MessageSquare, SearchX } from 'lucide-react';

export default function ChatArea({
  activeRoom,
  activeDMUser,
  messages,
  currentUser,
  typingUsers,
  searchQuery,
  onSearchChange,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleTheme,
  showOnlinePanel,
  onToggleOnlinePanel,
  onToggleMobileSidebar,
  onBackToRooms,
  onOpenSettings,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  onReactMessage,
  onDeleteMessage,
  onClearAllMessages,
  onImageClick
}) {
  const messagesEndRef = useRef(null);
  const [replyToMessage, setReplyToMessage] = useState(null);

  // Filter messages based on header search query
  const filteredMessages = messages.filter((msg) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchText = msg.text && msg.text.toLowerCase().includes(q);
    const matchSender = msg.senderName && msg.senderName.toLowerCase().includes(q);
    const matchFile = msg.file && msg.file.name && msg.file.name.toLowerCase().includes(q);
    return matchText || matchSender || matchFile;
  });

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  return (
    <main className="chat-area">
      <ChatHeader
        activeRoom={activeRoom}
        activeDMUser={activeDMUser}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        darkMode={darkMode}
        onToggleTheme={onToggleTheme}
        showOnlinePanel={showOnlinePanel}
        onToggleOnlinePanel={onToggleOnlinePanel}
        onToggleMobileSidebar={onToggleMobileSidebar}
        onBackToRooms={onBackToRooms}
        onOpenSettings={onOpenSettings}
        onClearAllMessages={onClearAllMessages}
      />

      {/* Message Feed Area */}
      <div className="messages-feed">
        {filteredMessages.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '0.75rem', marginTop: '2rem' }}>
            {searchQuery ? (
              <>
                <SearchX size={40} />
                <span>No messages match your search.</span>
              </>
            ) : (
              <>
                <MessageSquare size={40} />
                <span>No messages yet. Send the first message!</span>
              </>
            )}
          </div>
        ) : (
          filteredMessages.map((msg) => (
            <MessageItem
              key={msg.id}
              message={msg}
              currentUser={currentUser}
              onReact={onReactMessage}
              onReply={(targetMsg) => setReplyToMessage(targetMsg)}
              onDelete={onDeleteMessage}
              onImageClick={onImageClick}
            />
          ))
        )}

        {/* Real-time Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
            <span>
              {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Message Input Bar */}
      <MessageInput
        replyToMessage={replyToMessage}
        onCancelReply={() => setReplyToMessage(null)}
        onSendMessage={onSendMessage}
        onTypingStart={onTypingStart}
        onTypingStop={onTypingStop}
      />
    </main>
  );
}
