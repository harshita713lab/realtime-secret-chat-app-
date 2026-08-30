import React, { useState } from 'react';
import { ArrowLeft, Hash, Volume2, VolumeX, Moon, Sun, Users, Settings, Trash2, Search, X, MoreVertical } from 'lucide-react';
import { handleAvatarError, getSafeAvatarUrl } from '../utils/avatar';

export default function ChatHeader({
  activeRoom,
  activeDMUser,
  searchQuery,
  onSearchChange,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleTheme,
  showOnlinePanel,
  onToggleOnlinePanel,
  onBackToRooms,
  onOpenSettings,
  onClearAllMessages
}) {
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [show3DotsMenu, setShow3DotsMenu] = useState(false);

  return (
    <>
      <header className="chat-header">
        <div className="chat-header-info">
          {/* Back Arrow for WhatsApp Mobile Navigation */}
          {onBackToRooms && (
            <button
              className="mobile-back-btn"
              onClick={onBackToRooms}
              title="Back to Room List"
            >
              <ArrowLeft size={22} />
            </button>
          )}

          <div className="channel-title-wrapper">
            {activeDMUser ? (
              <>
                <div className="channel-title">
                  <img
                    src={getSafeAvatarUrl(activeDMUser.username, activeDMUser.avatar)}
                    alt={activeDMUser.username}
                    onError={(e) => handleAvatarError(e, activeDMUser.username)}
                    style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <span>{activeDMUser.username}</span>
                </div>
                <span className="channel-desc">Direct Message • Realtime Private Chat</span>
              </>
            ) : activeRoom ? (
              <>
                <div className="channel-title">
                  <Hash size={20} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                  <span>{activeRoom.name}</span>
                </div>
                <span className="channel-desc">{activeRoom.description}</span>
              </>
            ) : (
              <div className="channel-title">Select a room</div>
            )}
          </div>
        </div>

        <div className="header-actions">
          {/* Desktop Full Actions Bar */}
          <div className="desktop-actions-bar" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <input
              type="text"
              className="search-input-header"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />

            <button
              className="icon-btn"
              onClick={onClearAllMessages}
              title="Clear All Messages in Room"
              style={{ color: '#f87171' }}
            >
              <Trash2 size={18} />
            </button>

            <button
              className="icon-btn"
              onClick={onOpenSettings}
              title="Chat Settings & Themes"
            >
              <Settings size={18} />
            </button>

            <button
              className={`icon-btn ${soundEnabled ? 'active' : ''}`}
              onClick={onToggleSound}
              title={soundEnabled ? 'Sound Notifications On' : 'Muted'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>

            <button
              className="icon-btn"
              onClick={onToggleTheme}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              className={`icon-btn ${showOnlinePanel ? 'active' : ''}`}
              onClick={onToggleOnlinePanel}
              title="Toggle Member Sidebar"
            >
              <Users size={18} />
            </button>
          </div>

          {/* Mobile 3-Dots Dropdown Menu Container */}
          <div className="three-dots-container">
            <button
              className={`icon-btn mobile-3dots-btn ${show3DotsMenu ? 'active' : ''}`}
              onClick={() => setShow3DotsMenu(!show3DotsMenu)}
              title="More Features & Settings"
            >
              <MoreVertical size={20} />
            </button>

            {/* 3-Dots Popover Menu */}
            {show3DotsMenu && (
              <div className="three-dots-popover">
                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    setShowMobileSearch(!showMobileSearch);
                    setShow3DotsMenu(false);
                  }}
                >
                  <Search size={18} style={{ color: 'var(--accent-primary)' }} />
                  <span>Search Messages</span>
                </button>

                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    onOpenSettings();
                    setShow3DotsMenu(false);
                  }}
                >
                  <Settings size={18} style={{ color: 'var(--accent-primary)' }} />
                  <span>Settings & Themes</span>
                </button>

                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    onToggleSound();
                    setShow3DotsMenu(false);
                  }}
                >
                  {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                  <span>{soundEnabled ? 'Sound: On' : 'Sound: Muted'}</span>
                </button>

                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    onToggleTheme();
                    setShow3DotsMenu(false);
                  }}
                >
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                  <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
                </button>

                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    onToggleOnlinePanel();
                    setShow3DotsMenu(false);
                  }}
                >
                  <Users size={18} style={{ color: 'var(--accent-primary)' }} />
                  <span>Room Members</span>
                </button>

                <button
                  type="button"
                  className="three-dots-item"
                  onClick={() => {
                    onClearAllMessages();
                    setShow3DotsMenu(false);
                  }}
                  style={{ color: '#ef4444' }}
                >
                  <Trash2 size={18} />
                  <span>Clear All Messages</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sub-Header Search Row */}
      {showMobileSearch && (
        <div className="mobile-search-bar">
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="mobile-search-input"
            placeholder="Search messages in conversation..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            autoFocus
          />
          <button
            onClick={() => {
              setShowMobileSearch(false);
              onSearchChange('');
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}
