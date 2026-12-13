import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, X, Image as ImageIcon, FileText } from 'lucide-react';

export const ANIMATED_CHARACTERS = [
  { emoji: '🦊', label: 'Clever Fox' },
  { emoji: '🦉', label: 'Night Owl' },
  { emoji: '🚀', label: 'Launch' },
  { emoji: '🔮', label: 'Oracle' },
  { emoji: '⚡', label: 'O(1) Spark' },
  { emoji: '🐉', label: 'Dragon' },
  { emoji: '🪐', label: 'Orbit' },
  { emoji: '🎯', label: 'Bullseye' }
];

export default function MessageInput({
  replyToMessage,
  onCancelReply,
  onSendMessage,
  onTypingStart,
  onTypingStop
}) {
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showCharPicker, setShowCharPicker] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingEmitRef = useRef(0);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 112)}px`;
    }

    if (val.trim().length > 0) {
      const now = Date.now();
      if (now - lastTypingEmitRef.current > 900) {
        lastTypingEmitRef.current = now;
        onTypingStart?.();
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        lastTypingEmitRef.current = 0;
        onTypingStop?.();
      }, 1800);
    } else {
      lastTypingEmitRef.current = 0;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      onTypingStop?.();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : 'file',
        url: reader.result
      });
      setUploading(false);
      textareaRef.current?.focus();
    };
    reader.onerror = () => setUploading(false);
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    const cleanText = text.trim();
    if (!cleanText && !selectedFile) return;

    const replyData = replyToMessage
      ? {
          id: replyToMessage.id,
          senderName: replyToMessage.senderName,
          text: replyToMessage.isCharacter
            ? `${replyToMessage.character} Animated character`
            : replyToMessage.text,
          file: replyToMessage.file || null
        }
      : null;

    onSendMessage({
      text: cleanText,
      file: selectedFile,
      replyTo: replyData
    });

    setText('');
    setSelectedFile(null);
    setShowCharPicker(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    onTypingStop?.();
    onCancelReply?.();

    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleSendCharacter = (emoji) => {
    onSendMessage({
      text: '',
      isCharacter: true,
      character: emoji,
      replyTo: null
    });
    setShowCharPicker(false);
    onTypingStop?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Reply Preview Bar */}
      {replyToMessage && (
        <div className="reply-preview-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
            <span
              style={{
                width: '3px',
                height: '26px',
                borderRadius: '9999px',
                background: 'linear-gradient(180deg, #5eead4, #8b5cf6)',
                flexShrink: 0
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, color: '#5eead4', fontSize: '0.75rem' }}>
                Replying to {replyToMessage.senderName}
              </div>
              <div
                style={{
                  opacity: 0.78,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  width: '100%'
                }}
              >
                {replyToMessage.isCharacter
                  ? `${replyToMessage.character} Animated character`
                  : replyToMessage.text || (replyToMessage.file ? 'Attachment' : 'Message')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              opacity: 0.72,
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Selected File Strip */}
      {selectedFile && (
        <div className="reply-preview-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
            {selectedFile.type === 'image' ? <ImageIcon size={15} /> : <FileText size={15} />}
            <span style={{ fontWeight: 600, fontSize: '0.78rem' }}>{selectedFile.name}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedFile(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Animated Character Picker Popover */}
      {showCharPicker && (
        <div className="character-picker-popover">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.75 }}>
              Animated Characters
            </span>
            <button
              type="button"
              onClick={() => setShowCharPicker(false)}
              style={{ background: 'none', border: 'none', color: 'inherit', opacity: 0.65, cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <div className="character-grid">
            {ANIMATED_CHARACTERS.map((item) => (
              <button
                key={item.emoji}
                type="button"
                className="character-card-btn"
                onClick={() => handleSendCharacter(item.emoji)}
              >
                <span style={{ fontSize: '1.75rem' }}>{item.emoji}</span>
                <span style={{ fontSize: '0.62rem', opacity: 0.72, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fixed Bottom Composer */}
      <footer className="composer-footer">
        <form onSubmit={handleSend} className="composer-form">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="composer-tool-btn"
            onClick={() => setShowCharPicker((prev) => !prev)}
            title="Send Animated Character"
          >
            ✨
          </button>

          <button
            type="button"
            className="composer-tool-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Attach file or image"
            disabled={uploading}
          >
            <Paperclip size={16} />
          </button>

          <textarea
            ref={textareaRef}
            className="composer-textarea"
            rows={1}
            placeholder={uploading ? 'Loading attachment...' : 'Write a note or message...'}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            disabled={uploading}
          />

          <button
            type="submit"
            className="composer-send-btn"
            disabled={(!text.trim() && !selectedFile) || uploading}
          >
            Send
          </button>
        </form>
      </footer>
    </>
  );
}
