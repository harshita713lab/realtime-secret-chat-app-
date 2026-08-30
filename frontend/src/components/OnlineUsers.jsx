import React from 'react';
import { Users, MessageSquare } from 'lucide-react';
import { handleAvatarError, getSafeAvatarUrl } from '../utils/avatar';

export default function OnlineUsers({
  onlineUsers,
  currentUser,
  onSelectDM,
  isOpen = true
}) {
  return (
    <aside className={`online-users-panel ${isOpen ? 'mobile-open' : ''}`}>
      <div className="online-users-header">
        <Users size={18} style={{ color: 'var(--accent-primary)' }} />
        <span>Room Members ({onlineUsers.length})</span>
      </div>

      <div className="online-users-list">
        {onlineUsers.map((user) => {
          const isCurrent = currentUser && user.id === currentUser.id;
          const userAvatar = getSafeAvatarUrl(user.username, user.avatar);

          return (
            <div
              key={user.id}
              className="user-row"
              onClick={() => {
                if (!isCurrent) onSelectDM(user);
              }}
              title={isCurrent ? 'You' : `Direct message ${user.username}`}
            >
              <div className="user-avatar-wrapper">
                <img
                  src={userAvatar}
                  alt={user.username}
                  className="avatar-img"
                  onError={(e) => handleAvatarError(e, user.username)}
                  style={{ width: '34px', height: '34px' }}
                />
                <div className="status-dot online" />
              </div>

              <div className="user-text-details" style={{ flex: 1 }}>
                <span className="user-name-display" style={{ fontSize: '0.85rem' }}>
                  {user.username} {isCurrent && '(You)'}
                </span>
                <span className="user-status-text">Active Now</span>
              </div>

              {!isCurrent && (
                <button
                  className="icon-btn"
                  style={{ width: '28px', height: '28px', border: 'none', background: 'transparent' }}
                >
                  <MessageSquare size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
