import React from 'react';
import { Download, FileText, Reply, CornerDownRight, Trash2 } from 'lucide-react';
import { handleAvatarError, getSafeAvatarUrl } from '../utils/avatar';

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '😮', '🎉'];

// Check if message is pure emojis
const isOnlyEmojis = (text) => {
  if (!text) return false;
  const clean = text.trim();
  if (!clean) return false;
  const nonEmoji = clean.replace(/(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff]|\ufe0f|\u200d|\s)/g, '');
  return nonEmoji.length === 0;
};

// Count total emojis in text
const countEmojis = (text) => {
  if (!text) return 0;
  const clean = text.trim();
  const matches = clean.match(/(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/g);
  return matches ? matches.length : 1;
};

// Determine specialized motion animation class for 1 single emoji
const getSingleEmojiAnimClass = (text) => {
  const clean = text.trim();
  if (/[❤️💖💓💕💗💘]/u.test(clean)) return 'anim-heartbeat';
  if (/[😂🤣😆]/u.test(clean)) return 'anim-laugh';
  if (/[😊😄😃😁]/u.test(clean)) return 'anim-smile';
  if (/[😭😢😿]/u.test(clean)) return 'anim-cry';
  if (/[🔥]/u.test(clean)) return 'anim-fire';
  if (/[🎉🥳]/u.test(clean)) return 'anim-party';
  if (/[🚀]/u.test(clean)) return 'anim-rocket';
  return 'anim-bounce-pop';
};

export default function MessageItem({
  message,
  currentUser,
  onReact,
  onReply,
  onDelete,
  onImageClick
}) {
  if (message.isSystem) {
    return <div className="system-message">{message.text}</div>;
  }

  const isSelf = currentUser && message.senderId === currentUser.id;
  const avatarSrc = getSafeAvatarUrl(message.senderName, message.senderAvatar);
  const pureEmoji = !message.file && isOnlyEmojis(message.text);
  
  const emojiCount = pureEmoji ? countEmojis(message.text) : 0;
  const emojiSizeClass = emojiCount === 1 ? 'emoji-size-1' : emojiCount === 2 ? 'emoji-size-2' : 'emoji-size-3';
  const emojiAnimClass = emojiCount === 1 ? getSingleEmojiAnimClass(message.text) : '';

  return (
    <div className={`message-group ${isSelf ? 'self' : 'other'}`}>
      {!isSelf && (
        <img
          src={avatarSrc}
          alt={message.senderName}
          className="message-avatar"
          onError={(e) => handleAvatarError(e, message.senderName)}
        />
      )}

      <div className="message-content-wrapper">
        <div className="message-meta">
          {!isSelf && <span className="sender-name">{message.senderName}</span>}
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            {message.timestamp}
          </span>
        </div>

        <div
          className={`message-bubble ${pureEmoji ? 'emoji-only' : ''}`}
          onDoubleClick={() => onReply(message)}
          title="Double click to reply (WhatsApp / Instagram style)"
        >
          {/* Quick Actions Hover Toolbar (Reactions + Reply + Delete) */}
          <div className="reaction-trigger-popover">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="emoji-btn"
                onClick={() => onReact(message.id, emoji)}
                title={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              className="emoji-btn"
              onClick={() => onReply(message)}
              title="Reply to this message"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '4px', borderLeft: '1px solid var(--border-color)', paddingLeft: '6px' }}
            >
              <Reply size={14} style={{ color: 'var(--accent-primary)' }} />
            </button>
            <button
              type="button"
              className="emoji-btn"
              onClick={() => onDelete(message.id)}
              title="Delete this message"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '4px', borderLeft: '1px solid var(--border-color)', paddingLeft: '6px', color: '#ef4444' }}
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* Quoted Reply Snippet */}
          {message.replyTo && (
            <div className="quoted-reply-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                <CornerDownRight size={12} />
                <span>Replying to {message.replyTo.senderName}</span>
              </div>
              <p className="quoted-reply-text">
                {message.replyTo.text || (message.replyTo.file ? '📷 Attachment' : 'Message')}
              </p>
            </div>
          )}

          {/* Message Text */}
          {message.text && (
            <div className={`${pureEmoji ? `pure-emoji-text ${emojiSizeClass} ${emojiAnimClass}` : 'message-text-content'}`}>
              {message.text}
            </div>
          )}

          {/* Attached File/Image - FIXED */}
          {message.file && (
            <div className="message-attachment-container">
              {message.file.type === 'image' ? (
                <div className="image-wrapper">
                  <img
                    src={message.file.url}
                    alt={message.file.name || 'Attachment'}
                    className="attached-image"
                    onClick={() => onImageClick(message.file.url)}
                    loading="lazy"
                  />
                </div>
              ) : (
                <a
                  href={message.file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="attached-file-box"
                >
                  <FileText size={20} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{message.file.name}</span>
                    <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Click to download</span>
                  </div>
                  <Download size={16} style={{ marginLeft: 'auto' }} />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Reaction Display Badges */}
        {message.reactions && Object.keys(message.reactions).length > 0 && (
          <div className="reactions-bar">
            {Object.entries(message.reactions).map(([emoji, usersArr]) => {
              if (!Array.isArray(usersArr) || usersArr.length === 0) return null;
              const hasReacted = currentUser && usersArr.includes(currentUser.username);
              return (
                <span
                  key={emoji}
                  className={`reaction-badge ${hasReacted ? 'user-reacted' : ''}`}
                  onClick={() => onReact(message.id, emoji)}
                  title={`Reacted by: ${usersArr.join(', ')}`}
                >
                  <span>{emoji}</span>
                  <span style={{ fontWeight: 700 }}>{usersArr.length}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
