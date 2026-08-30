import React from 'react';
import { X, ExternalLink } from 'lucide-react';

export default function ImagePreviewModal({ imageUrl, onClose }) {
  if (!imageUrl) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 60 }}>
      <div
        style={{
          position: 'relative',
          maxWidth: '90vw',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            position: 'absolute',
            top: '-40px',
            right: '0',
            display: 'flex',
            gap: '0.5rem'
          }}
        >
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'white', background: 'rgba(0,0,0,0.5)', padding: '6px', borderRadius: '50%', display: 'flex' }}
            title="Open original"
          >
            <ExternalLink size={20} />
          </a>
          <button
            onClick={onClose}
            style={{ color: 'white', background: 'rgba(0,0,0,0.5)', border: 'none', padding: '6px', borderRadius: '50%', cursor: 'pointer', display: 'flex' }}
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        <img
          src={imageUrl}
          alt="Preview full size"
          style={{
            maxWidth: '100%',
            maxHeight: '85vh',
            borderRadius: '16px',
            objectFit: 'contain',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}
        />
      </div>
    </div>
  );
}
