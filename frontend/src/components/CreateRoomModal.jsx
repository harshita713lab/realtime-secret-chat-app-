import React, { useState } from 'react';
import { Hash, X, Plus } from 'lucide-react';

export default function CreateRoomModal({ onClose, onCreateRoom }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a channel name.');
      return;
    }
    setError('');
    onCreateRoom({ name: name.trim(), description: description.trim() });
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Hash size={24} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="modal-header-title" style={{ textAlign: 'left' }}>Create Channel</h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Channel Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. project-frontend"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={24}
            />
            {error && <span style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '2px' }}>{error}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="What is this channel about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={80}
            />
          </div>

          <button type="submit" className="btn-primary-action" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Plus size={18} />
            Create Channel
          </button>
        </form>
      </div>
    </div>
  );
}
