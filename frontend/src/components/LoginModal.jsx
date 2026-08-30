import React, { useState } from 'react';
import { MessageSquare, Sparkles } from 'lucide-react';

const PRESET_AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Taylor',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Morgan',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Riley',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Casey',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sam'
];

export default function LoginModal({ onJoin }) {
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username to continue.');
      return;
    }
    if (username.trim().length < 2) {
      setError('Username must be at least 2 characters long.');
      return;
    }
    setError('');
    onJoin(username.trim(), selectedAvatar);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div className="brand-icon" style={{ width: '48px', height: '48px' }}>
            <MessageSquare size={26} />
          </div>
          <h2 className="modal-header-title">Welcome to ChatApp</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Choose your nickname & avatar to start chatting in real-time
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Select Avatar</label>
            <div className="avatar-selection-grid">
              {PRESET_AVATARS.map((avatar, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`avatar-option-btn ${selectedAvatar === avatar ? 'selected' : ''}`}
                  onClick={() => setSelectedAvatar(avatar)}
                >
                  <img src={avatar} alt={`Avatar ${idx}`} style={{ width: '42px', height: '42px', borderRadius: '50%' }} />
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Alex_Dev"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              maxLength={20}
            />
            {error && <span style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '2px' }}>{error}</span>}
          </div>

          <button type="submit" className="btn-primary-action" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Sparkles size={18} />
            Join Chat Lounge
          </button>
        </form>
      </div>
    </div>
  );
}
