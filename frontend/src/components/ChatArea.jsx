import React, { useRef, useEffect, useState } from 'react';
import ChatHeader from './ChatHeader';
import MessageItem from './MessageItem';
import MessageInput from './MessageInput';
import { formatDateHeader, sanitizeRoomName, sanitizeHandle } from '../utils/security';

const QUICK_REACTIONS = ['💜', '🔥', '🧠', '✅', '😂', '😮'];

export default function ChatArea({
  activeRoom,
  messages,
  currentUser,
  onlinePeers,
  offlinePeers,
  typingUsers,
  searchQuery,
  onSearchChange,
  soundEnabled,
  onToggleSound,
  showMembersPanel,
  onToggleMembersPanel,
  onOpenMobileSidebar,
  onBackToRooms,
  onQuickReturn,
  onOpenSettings,
  onConnectRoom,
  roomJoinError,
  onClearRoomJoinError,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  onReactMessage,
  onDeleteMessage,
  onImageClick,
  onToast,
  themeMode,
  particleMode,
  bgImageUrl,
  bgDullness,
  customPanelBg,
  customHeaderBg
}) {
  const messagesEndRef = useRef(null);
  const particleCanvasRef = useRef(null);
  const panelRef = useRef(null);

  const [replyToMessage, setReplyToMessage] = useState(null);
  const [menuState, setMenuState] = useState(null);
  const [blankMode, setBlankMode] = useState('create'); // 'create' | 'join'
  const [blankRoomName, setBlankRoomName] = useState('');
  const [blankPersonName, setBlankPersonName] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);

  const filteredMessages = messages.filter((msg) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (msg.text && msg.text.toLowerCase().includes(q)) ||
      (msg.senderName && msg.senderName.toLowerCase().includes(q)) ||
      (msg.file?.name && msg.file.name.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingUsers.length, activeRoom?.id]);

  // Keep latest message visible when mobile keyboard resizes visualViewport
  useEffect(() => {
    const onVvResize = () => {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 60);
    };
    window.visualViewport?.addEventListener('resize', onVvResize);
    return () => window.visualViewport?.removeEventListener('resize', onVvResize);
  }, []);

  useEffect(() => {
    if (!menuState) return;
    const close = () => setMenuState(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuState]);

  // Workspace Live Particle Engine
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    const panel = panelRef.current;
    if (!canvas || !panel) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId = null;
    let particles = [];

    const resize = () => {
      canvas.width = panel.clientWidth || window.innerWidth;
      canvas.height = panel.clientHeight || window.innerHeight;
      const count = particleMode === 'none' ? 0 : 38;
      particles = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 2 + Math.random() * 5,
        vx: (Math.random() - 0.5) * 0.55,
        vy:
          particleMode === 'bubbles'
            ? -(0.3 + Math.random() * 0.7)
            : 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        tint: idx % 2 === 0 ? 'aqua' : 'blush'
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = themeMode === 'dark';

      if (particleMode !== 'none') {
        particles.forEach((p) => {
          p.phase += 0.03;
          p.x += p.vx + Math.sin(p.phase) * 0.25;
          p.y += p.vy;

          if (p.y < -14) p.y = canvas.height + 14;
          if (p.y > canvas.height + 14) p.y = -14;
          if (p.x < -14) p.x = canvas.width + 14;
          if (p.x > canvas.width + 14) p.x = -14;

          ctx.save();
          if (particleMode === 'stars') {
            const twinkle = 0.28 + 0.55 * Math.abs(Math.sin(p.phase));
            ctx.fillStyle =
              p.tint === 'aqua'
                ? `rgba(94, 234, 212, ${twinkle})`
                : isDark
                ? `rgba(224, 231, 255, ${twinkle})`
                : `rgba(124, 58, 237, ${twinkle * 0.7})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (particleMode === 'bubbles') {
            ctx.strokeStyle =
              p.tint === 'aqua'
                ? 'rgba(94, 234, 212, 0.36)'
                : 'rgba(244, 114, 182, 0.3)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 1.4, 0, Math.PI * 2);
            ctx.stroke();
          } else if (particleMode === 'petals') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.phase);
            ctx.fillStyle =
              p.tint === 'blush'
                ? 'rgba(244, 114, 182, 0.34)'
                : 'rgba(94, 234, 212, 0.28)';
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 1.3, p.size * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (particleMode === 'fireflies') {
            const glow = 0.3 + 0.65 * Math.abs(Math.sin(p.phase * 1.3));
            const color =
              p.tint === 'aqua'
                ? `rgba(94, 234, 212, ${glow})`
                : `rgba(250, 204, 21, ${glow})`;
            ctx.fillStyle = color;
            ctx.shadowColor =
              p.tint === 'aqua'
                ? 'rgba(94, 234, 212, 0.85)'
                : 'rgba(250, 204, 21, 0.8)';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      }

      animId = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [particleMode, themeMode]);

  const handleOpenBubbleMenu = (message, anchorEl) => {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const menuW = 184;
    const menuH = 172;
    let left = rect.left - menuW + 24;
    let top = rect.bottom + 6;

    if (left < 12) left = 12;
    if (left + menuW > window.innerWidth - 12) left = window.innerWidth - menuW - 12;
    if (top + menuH > window.innerHeight - 75) top = rect.top - menuH - 6;

    setMenuState({ message, left, top });
  };

  const handleCopyMessage = async (msg) => {
    const textToCopy = msg.isCharacter ? msg.character : msg.text || msg.file?.name || '';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const temp = document.createElement('textarea');
        temp.value = textToCopy;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      onToast?.('Copied to clipboard');
    } catch {
      onToast?.('Could not copy message');
    }
    setMenuState(null);
  };

  const handleBlankRoomJoin = async (e) => {
    e.preventDefault();
    const cleanRoom = sanitizeRoomName(blankRoomName);
    if (!cleanRoom) return;
    const cleanPerson = blankPersonName.trim()
      ? `@${sanitizeHandle(blankPersonName) || blankPersonName.trim().replace(/^@+/, '')}`
      : '';

    setJoiningRoom(true);
    const joined = await onConnectRoom({
      roomName: cleanRoom,
      personName: cleanPerson,
      mode: blankMode
    });
    setJoiningRoom(false);
    if (joined) {
      setBlankRoomName('');
      setBlankPersonName('');
    }
  };

  let lastDateHeader = null;

  return (
    <section
      ref={panelRef}
      className="workspace-chat-panel"
      style={customPanelBg ? { background: customPanelBg } : undefined}
    >
      {/* Dynamic Background Image Layer */}
      <div
        className="chat-bg-image-layer"
        style={{
          backgroundImage: bgImageUrl ? `url("${bgImageUrl}")` : 'none',
          opacity: bgImageUrl ? 1 : 0
        }}
      />

      {/* Dullness / Dimming Overlay Layer */}
      <div
        className="chat-bg-dim-layer"
        style={{ opacity: ((bgDullness ?? 25) / 100).toFixed(2) }}
      />

      {/* Live Particle Canvas */}
      <canvas ref={particleCanvasRef} className="chat-particle-canvas" />

      {/* Fixed Top Chat Header */}
      <ChatHeader
        activeRoom={activeRoom}
        onlinePeers={onlinePeers}
        offlinePeers={offlinePeers}
        typingUsers={typingUsers}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        showMembersPanel={showMembersPanel}
        onToggleMembersPanel={onToggleMembersPanel}
        onOpenMobileSidebar={onOpenMobileSidebar}
        onBackToRooms={onBackToRooms}
        onQuickReturn={onQuickReturn}
        onOpenSettings={onOpenSettings}
        customBgStyle={customHeaderBg}
      />

      {/* BLANK DEFAULT PAGE WHEN NO ROOM IS ENTERED */}
      {!activeRoom ? (
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem'
          }}
        >
          <form
            onSubmit={handleBlankRoomJoin}
            style={{
              width: '100%',
              maxWidth: '25rem',
              padding: '1.75rem',
              borderRadius: '1.5rem',
              background: 'var(--chat-input-bg)',
              border: '1px solid var(--chat-border)',
              boxShadow: '0 20px 50px -15px rgba(10, 14, 28, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.95rem'
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-code)',
                  fontSize: '0.68rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  color: '#5eead4',
                  marginBottom: '0.3rem'
                }}
              >
                Blank Private Workspace · Max 2 People
              </div>
              <h3 className="font-editorial" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
                {blankMode === 'create' ? 'Create Private Room' : 'Join Private Room'}
              </h3>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.78rem', opacity: 0.72, lineHeight: 1.5 }}>
                Only the 2 people who enter the exact same room name share its chats. Other users see this blank page.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
              <button
                type="button"
                className={`bg-tab-btn ${blankMode === 'create' ? 'active' : ''}`}
                style={{ padding: '0.48rem', textAlign: 'center' }}
                onClick={() => {
                  setBlankMode('create');
                  onClearRoomJoinError?.();
                }}
              >
                + Create Room
              </button>
              <button
                type="button"
                className={`bg-tab-btn ${blankMode === 'join' ? 'active' : ''}`}
                style={{ padding: '0.48rem', textAlign: 'center' }}
                onClick={() => {
                  setBlankMode('join');
                  onClearRoomJoinError?.();
                }}
              >
                Join Room
              </button>
            </div>

            {roomJoinError && (
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '0.85rem',
                  background: 'rgba(244, 63, 94, 0.14)',
                  border: '1px solid rgba(251, 113, 133, 0.5)',
                  color: '#fb7185',
                  fontSize: '0.76rem',
                  lineHeight: 1.45
                }}
              >
                {roomJoinError}
              </div>
            )}

            <div className="gate-field">
              <label className="gate-label">Exact Room Name (Case &amp; Spaces Matter)</label>
              <input
                type="text"
                className="gate-input"
                placeholder="e.g. Room 1, study_22, or even a single space"
                value={blankRoomName}
                onChange={(e) => {
                  setBlankRoomName(e.target.value);
                  onClearRoomJoinError?.();
                }}
                required
                autoFocus
              />
            </div>

            <div className="gate-field">
              <label className="gate-label">Person @username (Optional)</label>
              <input
                type="text"
                className="gate-input"
                placeholder="e.g. @aanya"
                value={blankPersonName}
                onChange={(e) => setBlankPersonName(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="gate-primary-btn"
              disabled={blankRoomName.length === 0 || joiningRoom}
            >
              {joiningRoom
                ? 'Checking 2-Person Room...'
                : blankMode === 'create'
                ? 'Create & Enter Room'
                : 'Join Shared Room'}
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* Scrollable Messages Stream */}
          <div className="messages-scroll-container">
            {roomJoinError && (
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '0.85rem',
                  background: 'rgba(244, 63, 94, 0.14)',
                  border: '1px solid rgba(251, 113, 133, 0.5)',
                  color: '#fb7185',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem'
                }}
              >
                <span>{roomJoinError}</span>
                <button
                  type="button"
                  onClick={onClearRoomJoinError}
                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
            )}

            {filteredMessages.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.84rem',
                  opacity: 0.65,
                  textAlign: 'center'
                }}
              >
                {searchQuery
                  ? 'No messages match your search.'
                  : 'Connected to empty private room. Share the exact room name with 1 other person (max 2).'}
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const dateLabel =
                  msg.dateLabel || formatDateHeader(msg.createdAt || Date.now());
                const showDateHeader = dateLabel !== lastDateHeader;
                if (showDateHeader) lastDateHeader = dateLabel;

                return (
                  <React.Fragment key={msg.id}>
                    {showDateHeader && (
                      <div className="date-header-row">
                        <span className="date-header-pill">{dateLabel}</span>
                      </div>
                    )}
                    <MessageItem
                      message={msg}
                      currentUser={currentUser}
                      isMenuOpenForMsg={menuState?.message?.id === msg.id}
                      onOpenMenu={handleOpenBubbleMenu}
                      onReact={onReactMessage}
                      onImageClick={onImageClick}
                    />
                  </React.Fragment>
                );
              })
            )}

            {/* Live Typing Indicator Pill inside Chat Stream */}
            {typingUsers.length > 0 && (
              <div className="typing-indicator-strip">
                <div className="typing-dots">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
                <span>
                  {typingUsers.map((u) => (u.startsWith('@') ? u : `@${u}`)).join(', ')}{' '}
                  {typingUsers.length === 1 ? 'is' : 'are'} typing...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Floating '^' Bubble Action Menu */}
          {menuState && (
            <div
              className="bubble-action-menu"
              style={{ left: `${menuState.left}px`, top: `${menuState.top}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bubble-react-bar">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="bubble-react-btn"
                    onClick={() => {
                      onReactMessage(menuState.message.id, emoji);
                      setMenuState(null);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="bubble-menu-item"
                onClick={() => {
                  setReplyToMessage(menuState.message);
                  setMenuState(null);
                }}
              >
                <span>Reply</span>
                <span style={{ opacity: 0.55 }}>↩</span>
              </button>

              <button
                type="button"
                className="bubble-menu-item"
                onClick={() => handleCopyMessage(menuState.message)}
              >
                <span>Copy</span>
                <span style={{ opacity: 0.55 }}>⎘</span>
              </button>

              <button
                type="button"
                className="bubble-menu-item danger"
                onClick={() => {
                  onDeleteMessage(menuState.message.id);
                  setMenuState(null);
                }}
              >
                <span>Delete</span>
                <span style={{ opacity: 0.65 }}>⌫</span>
              </button>
            </div>
          )}

          {/* Fixed Bottom Composer */}
          <MessageInput
            replyToMessage={replyToMessage}
            onCancelReply={() => setReplyToMessage(null)}
            onSendMessage={onSendMessage}
            onTypingStart={onTypingStart}
            onTypingStop={onTypingStop}
          />
        </>
      )}
    </section>
  );
}
