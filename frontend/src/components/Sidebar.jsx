import React from 'react';
import { MessageSquare, Hash, Plus, LogOut, Settings } from 'lucide-react';
import { handleAvatarError, getSafeAvatarUrl } from '../utils/avatar';

export default function Sidebar({
  currentUser,
  rooms,
  currentRoomId,
  activeDMUser,
  onlineUsers,
  unreadCounts,
  onSelectRoom,
  onSelectDM,
  onOpenCreateRoomModal,
  onOpenSettings,
  onLogout,
  mobileOpen,
  onCloseMobile
}) {
  const otherUsers = onlineUsers.filter(u => u.id !== currentUser?.id);

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="app-brand">
          <div className="brand-icon">
            <MessageSquare size={22} />
          </div>
          <span className="brand-name">ChatApp</span>
        </div>
      </div>

      <div className="sidebar-nav">
        {/* Public Channels Section */}
        <div className="sidebar-section">
          <span className="sidebar-section-title">CHANNELS</span>
          <button
            className="btn-add-room"
            onClick={onOpenCreateRoomModal}
            title="Create New Room"
          >
            <Plus size={18} />
          </button>
        </div>

        {rooms.map((room) => {
          const isActive = !activeDMUser && currentRoomId === room.id;
          const unread = unreadCounts[room.id] || 0;
          return (
            <div
              key={room.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                onSelectRoom(room.id);
                onCloseMobile();
              }}
            >
              <Hash size={18} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {room.name}
              </span>
              {unread > 0 && <span className="badge-unread">{unread}</span>}
            </div>
          );
        })}

        {/* Direct Messages Section */}
        <div className="sidebar-section" style={{ marginTop: '1.25rem' }}>
          <span className="sidebar-section-title">DIRECT MESSAGES ({otherUsers.length})</span>
        </div>

        {otherUsers.length === 0 ? (
          <div style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            No other users online right now.
          </div>
        ) : (
          otherUsers.map((u) => {
            const isActive = activeDMUser && activeDMUser.id === u.id;
            const dmKey = u.id;
            const unread = unreadCounts[dmKey] || 0;
            const userAvatar = getSafeAvatarUrl(u.username, u.avatar);

            return (
              <div
                key={u.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onSelectDM(u);
                  onCloseMobile();
                }}
              >
                <div style={{ position: 'relative' }}>
                  <img
                    src={userAvatar}
                    alt={u.username}
                    onError={(e) => handleAvatarError(e, u.username)}
                    style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '-1px',
                      right: '-1px',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#22c55e',
                      border: '1.5px solid var(--bg-sidebar)'
                    }}
                  />
                </div>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {u.username}
                </span>
                {unread > 0 && <span className="badge-unread">{unread}</span>}
              </div>
            );
          })
        )}
      </div>

      {/* User Profile Footer */}
      {currentUser && (
        <div className="sidebar-user-footer">
          <div className="user-profile-info">
            <div className="user-avatar-wrapper">
              <img
                src={getSafeAvatarUrl(currentUser.username, currentUser.avatar)}
                alt={currentUser.username}
                className="avatar-img"
                onError={(e) => handleAvatarError(e, currentUser.username)}
              />
              <div className="status-dot online" />
            </div>
            <div className="user-text-details">
              <span className="user-name-display">{currentUser.username}</span>
              <span className="user-status-text">Online</span>
            </div>
          </div>
          <button
            className="icon-btn"
            style={{ width: '32px', height: '32px', marginRight: '4px' }}
            onClick={onOpenSettings}
            title="Chat Settings"
          >
            <Settings size={16} />
          </button>
          <button
            className="icon-btn"
            style={{ width: '32px', height: '32px' }}
            onClick={onLogout}
            title="Leave Chat"
          >
            <LogOut size={16} />
          </button>
        </div>
      )}
    </aside>
  );
}
