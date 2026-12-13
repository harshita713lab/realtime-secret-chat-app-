import React, { useRef } from 'react';
import { FileText, Download } from 'lucide-react';
import { formatTimeShort } from '../utils/security';

export default function MessageItem({
  message,
  currentUser,
  isMenuOpenForMsg,
  onOpenMenu,
  onReact,
  onImageClick
}) {
  const [touchSelected, setTouchSelected] = React.useState(false);
  const holdTimerRef = useRef(null);
  const chevronRef = useRef(null);

  if (message.isSystem) {
    return (
      <div className="date-header-row">
        <span className="date-header-pill">{message.text}</span>
      </div>
    );
  }

  const isOutgoing =
    message.senderId === 'self' ||
    Boolean(
      currentUser &&
        (message.senderId === currentUser.uid ||
          message.senderName === currentUser.username)
    );

  const senderLabel = message.senderName?.startsWith('@')
    ? message.senderName
    : `@${message.senderName || 'peer'}`;

  const timeLabel =
    message.time || (message.createdAt ? formatTimeShort(message.createdAt) : '');

  const startHold = () => {
    clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setTouchSelected(true);
      if (chevronRef.current) {
        onOpenMenu(message, chevronRef.current);
      }
    }, 380);
  };

  const cancelHold = () => {
    clearTimeout(holdTimerRef.current);
  };

  const handleTouchTap = (e) => {
    if (e.pointerType === 'touch') {
      setTouchSelected((prev) => !prev);
    }
  };

  const reactionEntries = message.reactions
    ? Object.entries(message.reactions).filter(
        ([, users]) => Array.isArray(users) && users.length > 0
      )
    : [];

  return (
    <div className={`message-row ${isOutgoing ? 'outgoing' : 'incoming'}`}>
      {message.isCharacter ? (
        <div
          className={`msg-bubble-wrap character-only ${isMenuOpenForMsg || touchSelected ? 'show-actions' : ''}`}
          onPointerDown={startHold}
          onPointerUp={(e) => {
            cancelHold();
            handleTouchTap(e);
          }}
          onPointerLeave={cancelHold}
        >
          <button
            ref={chevronRef}
            type="button"
            className="chevron-trigger"
            style={isOutgoing ? { left: 0, right: 'auto' } : undefined}
            onClick={(e) => {
              e.stopPropagation();
              onOpenMenu(message, chevronRef.current);
            }}
            title="Message actions"
          >
            ^
          </button>

          <div className="telegram-sticker-anim">{message.character}</div>

          <div
            className="msg-time-stamp"
            style={{ textAlign: isOutgoing ? 'right' : 'left' }}
          >
            {timeLabel}
          </div>
        </div>
      ) : (
        <div
          className={`msg-bubble-wrap ${isOutgoing ? 'bubble-idr' : 'bubble-udr'} ${
            isMenuOpenForMsg || touchSelected ? 'show-actions' : ''
          }`}
          onPointerDown={startHold}
          onPointerUp={(e) => {
            cancelHold();
            handleTouchTap(e);
          }}
          onPointerLeave={cancelHold}
        >
          {/* '^' Trigger: Only visible on hover (desktop) or press-and-hold (mobile) */}
          <button
            ref={chevronRef}
            type="button"
            className="chevron-trigger"
            onClick={(e) => {
              e.stopPropagation();
              onOpenMenu(message, chevronRef.current);
            }}
            title="Message options"
          >
            ^
          </button>

          {!isOutgoing && <div className="msg-sender-label">{senderLabel}</div>}

          {message.replyTo && (
            <div className="msg-quoted-reply">
              <div style={{ fontWeight: 700 }}>{message.replyTo.senderName}</div>
              <div
                style={{
                  opacity: 0.85,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%'
                }}
              >
                {message.replyTo.text || (message.replyTo.file ? 'Attachment' : 'Message')}
              </div>
            </div>
          )}

          {message.text && <div className="msg-text-body">{message.text}</div>}

          {message.file && (
            <div>
              {message.file.type === 'image' ? (
                <img
                  src={message.file.url}
                  alt={message.file.name || 'Attachment'}
                  className="msg-attachment-img"
                  onClick={() => onImageClick && onImageClick(message.file.url)}
                  loading="lazy"
                />
              ) : (
                <a
                  href={message.file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="msg-attachment-file"
                >
                  <FileText size={16} />
                  <span style={{ flex: 1, fontWeight: 600 }}>{message.file.name}</span>
                  <Download size={14} />
                </a>
              )}
            </div>
          )}

          <div className="msg-time-stamp">{timeLabel}</div>
        </div>
      )}

      {reactionEntries.length > 0 && (
        <div className="msg-reactions-row">
          {reactionEntries.map(([emoji, usersArr]) => {
            const hasReacted =
              currentUser && usersArr.includes(currentUser.username);
            return (
              <button
                key={emoji}
                type="button"
                className={`reaction-pill ${hasReacted ? 'reacted' : ''}`}
                onClick={() => onReact(message.id, emoji)}
                title={`Reacted by: ${usersArr.join(', ')}`}
              >
                <span>{emoji}</span>
                <span style={{ fontWeight: 700, fontSize: '0.68rem' }}>
                  {usersArr.length}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
