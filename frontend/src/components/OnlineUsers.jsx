import React from 'react';
import { Users, X } from 'lucide-react';
import { formatLastSeen } from '../utils/security';

export default function OnlineUsers({
  members = [],
  currentUser,
  typingUsers = [],
  isOpen,
  onClose
}) {
  if (!isOpen) return null;

  const onlineList = members.filter((m) => m.status === 'online');
  const offlineList = members.filter((m) => m.status !== 'online');

  const renderRow = (member) => {
    const isSelf = currentUser && member.id === currentUser.uid;
    const isOnline = member.status === 'online';
    const isTyping = typingUsers.some(
      (t) => t.toLowerCase() === String(member.username || '').toLowerCase()
    );

    return (
      <div
        key={member.id}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          padding: '0.55rem 0.65rem',
          borderRadius: '0.85rem',
          background: isOnline ? 'rgba(45, 212, 191, 0.08)' : 'transparent',
          border: '1px solid var(--chat-border)'
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '0.75rem',
            background: isOnline
              ? 'linear-gradient(135deg, #2dd4bf, #7c3aed)'
              : 'rgba(100, 116, 139, 0.35)',
            color: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.72rem',
            position: 'relative',
            flexShrink: 0
          }}
        >
          {(member.username || 'U').slice(0, 2).toUpperCase()}
          <span
            className="room-status-corner"
            style={{
              background: isOnline ? '#2dd4bf' : '#64748b',
              borderColor: 'var(--chat-sidebar-bg)'
            }}
          />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-code)',
              fontSize: '0.78rem',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            @{member.username} {isSelf ? '(You)' : ''}
          </div>
          <div style={{ fontSize: '0.68rem', opacity: 0.72 }}>
            {isTyping ? (
              <span style={{ color: '#5eead4', fontWeight: 600 }}>Typing...</span>
            ) : isOnline ? (
              'Online now'
            ) : (
              formatLastSeen(member.lastSeen)
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <aside className="online-members-panel">
      <div
        style={{
          height: '66px',
          padding: '0 1rem',
          borderBottom: '1px solid var(--chat-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.86rem' }}>
          <Users size={16} style={{ color: '#5eead4' }} />
          <span>Room Presence ({onlineList.length} online)</span>
        </div>
        <button
          type="button"
          className="header-icon-btn"
          style={{ width: '30px', height: '30px' }}
          onClick={onClose}
          title="Close"
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {onlineList.length > 0 && (
          <>
            <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.65, fontWeight: 700 }}>
              Online ({onlineList.length})
            </div>
            {onlineList.map(renderRow)}
          </>
        )}

        {offlineList.length > 0 && (
          <>
            <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.65, fontWeight: 700, marginTop: '0.5rem' }}>
              Offline ({offlineList.length})
            </div>
            {offlineList.map(renderRow)}
          </>
        )}

        {members.length === 0 && (
          <div style={{ fontSize: '0.78rem', opacity: 0.65 }}>
            No presence records in this room yet.
          </div>
        )}
      </div>
    </aside>
  );
}
