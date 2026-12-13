import React, { useState } from 'react';
import { ArrowLeft, Search, Volume2, VolumeX, Users, X } from 'lucide-react';
import { formatLastSeen } from '../utils/security';

export default function ChatHeader({
  activeRoom,
  onlinePeers = [],
  offlinePeers = [],
  typingUsers = [],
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
  customBgStyle
}) {
  const [showSearchBar, setShowSearchBar] = useState(false);

  const anyPeerOnline = onlinePeers.length > 0;
  const mostRecentOffline = offlinePeers
    .slice()
    .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))[0];

  const renderPresenceStatus = () => {
    if (typingUsers.length > 0) {
      return (
        <span className="header-typing-text">
          <span>
            {typingUsers.map((u) => (u.startsWith('@') ? u : `@${u}`)).join(', ')}{' '}
            {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </span>
        </span>
      );
    }

    if (anyPeerOnline) {
      const names = onlinePeers
        .map((p) => (p.username?.startsWith('@') ? p.username : `@${p.username}`))
        .join(', ');
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', opacity: 0.85 }}>
          <span className="presence-dot online" style={{ width: '7px', height: '7px' }} />
          <span>Online · {names}</span>
        </span>
      );
    }

    if (mostRecentOffline?.lastSeen) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', opacity: 0.7 }}>
          <span className="presence-dot offline" style={{ width: '7px', height: '7px' }} />
          <span>Offline · {formatLastSeen(mostRecentOffline.lastSeen)}</span>
        </span>
      );
    }

    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', opacity: 0.7 }}>
        <span className="presence-dot offline" style={{ width: '7px', height: '7px' }} />
        <span>Offline · Waiting for peer to join room</span>
      </span>
    );
  };

  return (
    <>
      <header
        className="workspace-chat-header"
        style={customBgStyle ? { background: customBgStyle } : undefined}
      >
        <div className="header-left">
          <button
            type="button"
            className="mobile-back-btn"
            onClick={onBackToRooms || onOpenMobileSidebar}
            title="Back to Rooms List"
          >
            <ArrowLeft size={17} />
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileSidebar}
            title="Open Rooms"
          >
            ☰
          </button>

          {activeRoom ? (
            <>
              <div className="header-room-avatar">
                <span>{activeRoom.initials || activeRoom.name.slice(0, 2).toUpperCase()}</span>
                <span
                  className="room-status-corner"
                  style={{
                    background: anyPeerOnline ? '#2dd4bf' : '#64748b',
                    borderColor: 'var(--chat-sidebar-bg)'
                  }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <div className="header-title-row">
                  <h2 className="header-room-title" style={{ whiteSpace: 'pre' }}>
                    {activeRoom.name.trim() === '' ? `[Space ×${activeRoom.name.length}]` : activeRoom.name}
                  </h2>
                  {activeRoom.person && (
                    <span className="header-person-pill">with {activeRoom.person}</span>
                  )}
                </div>
                <p className="header-presence-line">{renderPresenceStatus()}</p>
              </div>
            </>
          ) : (
            <div style={{ minWidth: 0 }}>
              <h2 className="header-room-title" style={{ opacity: 0.78 }}>
                Private Study Workspace
              </h2>
              <p className="header-presence-line" style={{ opacity: 0.6 }}>
                Enter a shared room name to connect (max 2 people per room)
              </p>
            </div>
          )}
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`header-icon-btn ${showSearchBar ? 'active' : ''}`}
            onClick={() => setShowSearchBar((prev) => !prev)}
            title="Search Messages"
          >
            <Search size={15} />
          </button>

          <button
            type="button"
            className={`header-icon-btn hide-on-xs ${soundEnabled ? 'active' : ''}`}
            onClick={onToggleSound}
            title={soundEnabled ? 'Sound On' : 'Muted'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          <button
            type="button"
            className={`header-icon-btn ${showMembersPanel ? 'active' : ''}`}
            onClick={onToggleMembersPanel}
            title="Online & Room Members"
          >
            <Users size={15} />
          </button>

          <button
            type="button"
            className="pill-action-btn header-esc-pill"
            onClick={onQuickReturn}
            title="Return to DSA Notes (Esc)"
          >
            <span className="hide-on-mobile">Notes (Esc)</span>
            <span className="show-on-mobile">Esc</span>
          </button>

          <button
            type="button"
            className="header-icon-btn"
            onClick={onOpenSettings}
            title="Workspace Settings"
          >
            ⚙
          </button>
        </div>
      </header>

      {showSearchBar && (
        <div className="header-search-bar">
          <Search size={15} style={{ opacity: 0.65 }} />
          <input
            type="text"
            className="compact-input"
            placeholder="Search messages in this room..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            autoFocus
          />
          <button
            type="button"
            className="header-icon-btn"
            style={{ width: '30px', height: '30px' }}
            onClick={() => {
              onSearchChange('');
              setShowSearchBar(false);
            }}
            title="Close Search"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
