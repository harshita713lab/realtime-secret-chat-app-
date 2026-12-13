import React, { useState } from 'react';
import { sanitizeRoomName, sanitizeHandle } from '../utils/security';

export default function Sidebar({
  currentUser,
  rooms,
  activeRoomId,
  roomPresenceMap = {},
  unreadCounts = {},
  roomJoinError = '',
  onClearRoomJoinError,
  isRtdbReady = false,
  rtdbError = '',
  themeMode,
  customBgStyle,
  mobileOpen,
  onCloseMobile,
  onSelectRoom,
  onConnectRoom,
  onQuickReturn,
  onToggleTheme,
  onOpenSettings
}) {
  const [roomMode, setRoomMode] = useState('create'); // 'create' | 'join'
  const [roomInput, setRoomInput] = useState('');
  const [personInput, setPersonInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    const cleanRoom = sanitizeRoomName(roomInput);
    if (cleanRoom.length === 0) return;
    const cleanPerson = personInput.trim()
      ? `@${sanitizeHandle(personInput) || personInput.trim().replace(/^@+/, '')}`
      : '';

    setSubmitting(true);
    const joined = await onConnectRoom({
      roomName: cleanRoom,
      personName: cleanPerson,
      mode: roomMode
    });
    setSubmitting(false);

    if (joined) {
      setRoomInput('');
      setPersonInput('');
      onCloseMobile();
    }
  };

  return (
    <aside
      className={`workspace-sidebar ${mobileOpen ? 'mobile-open' : ''}`}
      style={customBgStyle ? { background: customBgStyle } : undefined}
    >
      {/* User Identity Pill & Quick Return */}
      <div className="sidebar-identity-bar">
        <div className="sidebar-user-meta">
          <span
            className={`presence-dot ${isRtdbReady && !rtdbError ? 'online' : 'offline'}`}
            title={isRtdbReady && !rtdbError ? 'Firebase Cloud Sync Active' : 'Local Sync Only'}
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '0.84rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              @{currentUser?.username || 'scholar'}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '0.66rem',
                color: isRtdbReady && !rtdbError ? '#2dd4bf' : '#fb7185',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {isRtdbReady && !rtdbError
                ? '● Live Firebase Sync'
                : rtdbError || '○ Firebase Config Missing'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
          <button
            type="button"
            className="pill-action-btn"
            onClick={onQuickReturn}
            title="Return to DSA Notes (Esc)"
          >
            Notes (Esc)
          </button>
          <button
            type="button"
            className="mobile-sidebar-close-btn"
            onClick={onCloseMobile}
            title="Close sidebar"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Create Room / Join Room Form */}
      <form className="room-connector-box" onSubmit={handleRoomSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem' }}>
          <button
            type="button"
            className={`bg-tab-btn ${roomMode === 'create' ? 'active' : ''}`}
            style={{ padding: '0.42rem 0.5rem', textAlign: 'center', fontSize: '0.73rem' }}
            onClick={() => {
              setRoomMode('create');
              onClearRoomJoinError?.();
            }}
          >
            + Create Room
          </button>
          <button
            type="button"
            className={`bg-tab-btn ${roomMode === 'join' ? 'active' : ''}`}
            style={{ padding: '0.42rem 0.5rem', textAlign: 'center', fontSize: '0.73rem' }}
            onClick={() => {
              setRoomMode('join');
              onClearRoomJoinError?.();
            }}
          >
            Join Room
          </button>
        </div>

        <input
          type="text"
          className="compact-input"
          placeholder={
            roomMode === 'create'
              ? 'New room name (spaces/case exact)'
              : 'Exact room name to join'
          }
          value={roomInput}
          onChange={(e) => {
            setRoomInput(e.target.value);
            onClearRoomJoinError?.();
          }}
        />

        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <input
            type="text"
            className="compact-input"
            placeholder="Partner @username (optional)"
            value={personInput}
            onChange={(e) => setPersonInput(e.target.value)}
          />
          <button
            type="submit"
            className="connect-btn"
            disabled={roomInput.length === 0 || submitting}
          >
            {submitting ? '...' : roomMode === 'create' ? 'Create' : 'Join'}
          </button>
        </div>

        <div style={{ fontSize: '0.66rem', opacity: 0.65, lineHeight: 1.35 }}>
          Max 2 people per room. Small/capital letters, numbers &amp; spaces (&quot; &quot;) must match exactly.
        </div>

        {roomJoinError && (
          <div
            style={{
              padding: '0.5rem 0.65rem',
              borderRadius: '0.7rem',
              background: 'rgba(244, 63, 94, 0.14)',
              border: '1px solid rgba(251, 113, 133, 0.5)',
              color: '#fb7185',
              fontSize: '0.72rem',
              lineHeight: 1.4
            }}
          >
            {roomJoinError}
          </div>
        )}
      </form>

      {/* Connected Rooms Header */}
      <div className="rooms-list-header">
        <span>Your Rooms</span>
        <span style={{ fontFamily: 'var(--font-code)' }}>{rooms.length}</span>
      </div>

      {/* Connected Rooms List */}
      <div className="connected-rooms-list">
        {rooms.length === 0 ? (
          <div
            style={{
              padding: '1.25rem 0.75rem',
              fontSize: '0.76rem',
              opacity: 0.68,
              textAlign: 'center',
              lineHeight: 1.55
            }}
          >
            No rooms yet. Use <strong>+ Create Room</strong> or <strong>Join Room</strong> above (max 2 people per room).
          </div>
        ) : (
          rooms.map((room) => {
            const isActive = room.id === activeRoomId;
            const presence = roomPresenceMap[room.id] || {};
            const isPeerOnline = Boolean(presence.anyPeerOnline);
            const unread = unreadCounts[room.id] || 0;

            return (
              <button
                key={room.id}
                type="button"
                className={`room-list-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onSelectRoom(room.id);
                  onCloseMobile();
                }}
              >
                <div className="room-avatar-badge">
                  <span>{room.initials || room.name.slice(0, 2).toUpperCase()}</span>
                  <span
                    className="room-status-corner"
                    style={{
                      background: isPeerOnline ? '#2dd4bf' : '#64748b'
                    }}
                    title={isPeerOnline ? 'Member online' : 'Offline'}
                  />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: '0.84rem',
                        whiteSpace: 'pre',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {room.name.trim() === '' ? `[Space ×${room.name.length}]` : room.name}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-code)',
                        fontSize: '0.64rem',
                        opacity: 0.62,
                        flexShrink: 0
                      }}
                    >
                      {room.lastTime || room.person || ''}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', marginTop: '0.15rem' }}>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        opacity: presence.typingLabel ? 0.95 : 0.68,
                        color: presence.typingLabel ? '#5eead4' : 'inherit',
                        fontWeight: presence.typingLabel ? 600 : 400,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {presence.typingLabel
                        ? presence.typingLabel
                        : room.lastPreview || (room.person ? `with ${room.person}` : 'Private 2-person room')}
                    </span>
                    {unread > 0 && (
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '9999px',
                          background: 'linear-gradient(135deg, #2dd4bf, #7c3aed)',
                          color: '#f8fafc',
                          flexShrink: 0
                        }}
                      >
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Sidebar Footer: Light/Dark Toggle & Settings */}
      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-footer-btn"
          style={{ flex: 1 }}
          onClick={onToggleTheme}
        >
          <span>{themeMode === 'dark' ? '☾' : '☀'}</span>
          <span>{themeMode === 'dark' ? 'Dark Blue' : 'Soft Light'}</span>
        </button>

        <button
          type="button"
          className="sidebar-footer-btn"
          onClick={onOpenSettings}
        >
          <span>⚙</span>
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
