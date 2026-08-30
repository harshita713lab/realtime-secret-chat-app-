import React, { useState, useRef } from 'react';
import { Send, Paperclip, Smile, X, Image as ImageIcon, FileText, CornerDownRight } from 'lucide-react';

const EMOJI_LIST = ['😊', '😂', '🔥', '❤️', '👍', '🎉', '🚀', '💯', '✨', '🙌', '😎', '💡'];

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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const handleTextChange = (e) => {
    setText(e.target.value);

    // Dispatch real-time typing events
    if (onTypingStart) onTypingStart();

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (onTypingStop) onTypingStop();
    }, 1500);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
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
      if (textareaRef.current) textareaRef.current.focus();
    };

    reader.onerror = () => {
      console.error("File reading failed");
      setUploading(false);
    };

    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    
    // Trim only whitespace, preserve single spaces between words
    const cleanText = text.trim();
    if (!cleanText && !selectedFile) return;

    const replyData = replyToMessage
      ? {
          id: replyToMessage.id,
          senderName: replyToMessage.senderName,
          text: replyToMessage.text,
          file: replyToMessage.file
        }
      : null;

    onSendMessage({
      text: cleanText, // Use trimmed text
      file: selectedFile,
      replyTo: replyData
    });

    setText('');
    setSelectedFile(null);
    setShowEmojiPicker(false);
    if (onCancelReply) onCancelReply();
    if (onTypingStop) onTypingStop();
    
    setTimeout(() => {
      if (textareaRef.current) textareaRef.current.focus();
    }, 0);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const addEmoji = (emoji) => {
    setText((prev) => prev + emoji);
    setShowEmojiPicker(false);
    
    // Immediately return focus to textarea so pressing Enter right after sends the message!
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 0);
  };

  return (
    <div className="message-input-container">
      {/* Quoted Reply Banner */}
      {replyToMessage && (
        <div className="reply-preview-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
            <CornerDownRight size={16} />
            <span>Replying to {replyToMessage.senderName}</span>
          </div>
          <span className="reply-preview-snippet">
            {replyToMessage.text || (replyToMessage.file ? '📷 Attachment' : 'Message')}
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* File Attachment Preview Strip */}
      {selectedFile && (
        <div className="file-preview-strip">
          {selectedFile.type === 'image' ? <ImageIcon size={18} /> : <FileText size={18} />}
          <span style={{ fontWeight: 600, flex: 1 }}>{selectedFile.name}</span>
          <button
            type="button"
            onClick={() => setSelectedFile(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Emoji Picker Popover */}
      {showEmojiPicker && (
        <div className="emoji-picker-popover">
          {EMOJI_LIST.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="emoji-btn"
              onClick={() => addEmoji(emoji)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addEmoji(emoji);
                }
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSend} className="input-box-wrapper">
        {/* Attachment Upload Button */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
        <button
          type="button"
          className="icon-btn"
          style={{ width: '32px', height: '32px', border: 'none', background: 'none' }}
          onClick={() => fileInputRef.current?.click()}
          title="Attach file or image"
          disabled={uploading}
        >
          <Paperclip size={18} />
        </button>

        {/* Emoji Button */}
        <button
          type="button"
          className="icon-btn"
          style={{ width: '32px', height: '32px', border: 'none', background: 'none' }}
          onClick={() => {
            setShowEmojiPicker(!showEmojiPicker);
            if (!showEmojiPicker && textareaRef.current) {
              textareaRef.current.focus();
            }
          }}
          title="Insert Emoji"
        >
          <Smile size={18} />
        </button>

        {/* Text Input */}
        <textarea
          ref={textareaRef}
          className="chat-input-textarea"
          placeholder={uploading ? 'Uploading attachment...' : 'Type a message... (Press Enter to send)'}
          rows={1}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          disabled={uploading}
        />

        {/* Send Button */}
        <button
          type="submit"
          className="btn-send"
          disabled={(!text.trim() && !selectedFile) || uploading}
          title="Send Message"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
