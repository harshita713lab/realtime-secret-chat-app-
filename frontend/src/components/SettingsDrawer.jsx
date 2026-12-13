import React, { useState, useRef } from 'react';

const GRADIENT_PRESETS = [
  {
    name: 'Aqua Blush Mist',
    css: 'linear-gradient(145deg, #e0f7f4 0%, #ede9fe 48%, #fce7f3 100%)'
  },
  {
    name: 'Deep Aqua Nocturne',
    css: 'linear-gradient(155deg, #0b1322 0%, #102a38 52%, #231936 100%)'
  },
  {
    name: 'Soft Lavender Mist',
    css: 'linear-gradient(145deg, #eef2ff 0%, #f3e8ff 52%, #e0f2fe 100%)'
  },
  {
    name: 'Midnight Indigo',
    css: 'linear-gradient(155deg, #0b1120 0%, #151e38 55%, #1e1b4b 100%)'
  },
  {
    name: 'Warm Dusk & Slate',
    css: 'linear-gradient(145deg, #1b1929 0%, #262238 50%, #162436 100%)'
  },
  {
    name: 'Periwinkle Cloud',
    css: 'linear-gradient(135deg, #e5eaf8 0%, #ede4f7 50%, #f5ece6 100%)'
  }
];

// Pure color circles only (no text labels on circles; never #000000 or #FFFFFF)
const PURE_COLOR_CIRCLES = [
  '#0e1526',
  '#112432',
  '#1d1b31',
  '#152736',
  '#261e2f',
  '#e3f4f3',
  '#eae8f5',
  '#e3ebf7',
  '#f5e9f0',
  '#f2ece4'
];

const PRESET_IMAGES = [
  {
    name: 'Astral Library',
    url: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80'
  },
  {
    name: 'Nocturne Peaks',
    url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80'
  },
  {
    name: 'Soft Lavender Sky',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80'
  },
  {
    name: 'Quiet Study Rain',
    url: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1200&q=80'
  }
];

const SECTION_SWATCHES = {
  dark: {
    sidebar: ['#0e1628', '#0e1f2c', '#181629', '#131d2e', '#1c1829'],
    header: ['#111c33', '#102433', '#1d1a30', '#132238', '#211c30'],
    panel: [
      'linear-gradient(155deg, #0b1120 0%, #111b33 52%, #13233a 85%, #1b1830 100%)',
      'linear-gradient(155deg, #0b1322 0%, #102a38 52%, #231936 100%)',
      'linear-gradient(155deg, #101224 0%, #191730 55%, #142038 100%)'
    ]
  },
  light: {
    sidebar: ['#ebe9f7', '#e2f2f3', '#f2e9f2', '#e5ecf8', '#f3ede6'],
    header: ['#e7eefb', '#dff2f4', '#f3e8f4', '#e4eff7', '#f4ede8'],
    panel: [
      'linear-gradient(145deg, #eef2ff 0%, #f3e8ff 46%, #e2f5f8 82%, #faeef4 100%)',
      'linear-gradient(145deg, #e0f7f4 0%, #ede9fe 48%, #fce7f3 100%)',
      'linear-gradient(145deg, #f4effa 0%, #eaeefc 52%, #f5eee8 100%)'
    ]
  }
};

const PARTICLE_OPTIONS = [
  { id: 'stars', label: '✦ Stars' },
  { id: 'bubbles', label: '○ Bubbles' },
  { id: 'petals', label: '❀ Petals / Leaves' },
  { id: 'fireflies', label: '✧ Fireflies' },
  { id: 'none', label: 'Off (No Particles)' }
];

export default function SettingsDrawer({
  isOpen,
  onClose,
  themeMode,
  onSetThemeMode,
  soundEnabled,
  onToggleSound,
  onSignOut,
  sectionColors,
  onSetSectionColor,
  onResetSectionColors,
  bgImageUrl,
  onSetBgImage,
  bgDullness,
  onSetBgDullness,
  particleMode,
  onSetParticleMode,
  activeRoomName,
  onClearChat,
  onDeleteChat,
  canDeleteRoom,
  onToast
}) {
  const [subPanel, setSubPanel] = useState('main'); // 'main' | 'jism' | 'background'
  const [bgTab, setBgTab] = useState('gradients'); // 'gradients' | 'colors' | 'images' | 'particles' | 'gallery'
  const [confirmAction, setConfirmAction] = useState(null); // null | 'clear' | 'delete'
  const galleryInputRef = useRef(null);

  if (!isOpen) return null;

  const currentSwatches = SECTION_SWATCHES[themeMode] || SECTION_SWATCHES.dark;
  const currentCustom = sectionColors?.[themeMode] || {
    sidebar: '',
    header: '',
    panel: ''
  };

  const handleClose = () => {
    setSubPanel('main');
    setConfirmAction(null);
    onClose();
  };

  const handleGalleryUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onSetBgImage(ev.target.result);
      onToast?.('Custom gallery wallpaper applied');
    };
    reader.readAsDataURL(file);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  return (
    <>
      <div className="settings-backdrop" onClick={handleClose} />

      <aside className="settings-drawer">
        {/* Drawer Header */}
        <div className="settings-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            {subPanel !== 'main' && (
              <button
                type="button"
                className="pill-action-btn"
                style={{ padding: '0.28rem 0.65rem', fontSize: '0.72rem' }}
                onClick={() => setSubPanel('main')}
              >
                ← Menu
              </button>
            )}
            <h3 className="font-editorial" style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
              {subPanel === 'main'
                ? 'Settings'
                : subPanel === 'jism'
                ? 'Jism · Appearance'
                : 'Background'}
            </h3>
          </div>

          <button
            type="button"
            className="header-icon-btn"
            style={{ width: '32px', height: '32px' }}
            onClick={handleClose}
            title="Close Settings"
          >
            ✕
          </button>
        </div>

        {/* Drawer Body */}
        <div className="settings-drawer-body">
          {/* MAIN WRITTEN MENU: Jism, Background, Clear chat, Delete chat */}
          {subPanel === 'main' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <p style={{ fontSize: '0.76rem', opacity: 0.65, margin: '0 0 0.2rem' }}>
                Workspace preferences &amp; room controls
              </p>

              <button
                type="button"
                className="settings-menu-card"
                onClick={() => setSubPanel('jism')}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Jism</div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                    Light / Dark tone &amp; multi-section colors
                  </div>
                </div>
                <span style={{ opacity: 0.6 }}>→</span>
              </button>

              <button
                type="button"
                className="settings-menu-card"
                onClick={() => setSubPanel('background')}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Background</div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                    Gradients, Colors, Images, Particles &amp; Gallery
                  </div>
                </div>
                <span style={{ opacity: 0.6 }}>→</span>
              </button>

              {onToggleSound && (
                <button
                  type="button"
                  className="settings-menu-card"
                  onClick={onToggleSound}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Message Sound</div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                      {soundEnabled ? 'Notification chime enabled' : 'Muted'}
                    </div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '0.72rem', color: soundEnabled ? '#5eead4' : 'inherit', opacity: soundEnabled ? 1 : 0.6 }}>
                    {soundEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {/* Clear chat */}
              {confirmAction === 'clear' ? (
                <div className="dullness-card" style={{ borderColor: 'rgba(251, 191, 36, 0.55)' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fbbf24' }}>
                    Clear all messages in #{activeRoomName}?
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <button
                      type="button"
                      className="gate-secondary-btn"
                      style={{ flex: 1, padding: '0.45rem' }}
                      onClick={() => setConfirmAction(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="connect-btn"
                      style={{ flex: 1, background: '#d97706' }}
                      onClick={() => {
                        onClearChat();
                        setConfirmAction(null);
                        handleClose();
                      }}
                    >
                      Clear chat
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="settings-menu-card warn-hover"
                  onClick={() => {
                    if (!activeRoomName) {
                      onToast?.('Enter a room first');
                      return;
                    }
                    setConfirmAction('clear');
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#fbbf24' }}>
                      Clear chat
                    </div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                      Erase all messages in the current room
                    </div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '0.7rem', opacity: 0.62 }}>
                    CLEAR
                  </span>
                </button>
              )}

              {/* Delete chat */}
              {confirmAction === 'delete' ? (
                <div className="dullness-card" style={{ borderColor: 'rgba(251, 113, 133, 0.55)' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fb7185' }}>
                    Delete &amp; disconnect #{activeRoomName}?
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <button
                      type="button"
                      className="gate-secondary-btn"
                      style={{ flex: 1, padding: '0.45rem' }}
                      onClick={() => setConfirmAction(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="connect-btn"
                      style={{ flex: 1, background: '#e11d48' }}
                      onClick={() => {
                        onDeleteChat();
                        setConfirmAction(null);
                        handleClose();
                      }}
                    >
                      Delete chat
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="settings-menu-card danger-hover"
                  onClick={() => {
                    if (!canDeleteRoom) {
                      onToast?.('At least one study room stays active');
                      return;
                    }
                    setConfirmAction('delete');
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#fb7185' }}>
                      Delete chat
                    </div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                      Disconnect &amp; remove this shared room
                    </div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '0.7rem', opacity: 0.62 }}>
                    DELETE
                  </span>
                </button>
              )}

              {onSignOut && (
                <button
                  type="button"
                  className="settings-menu-card"
                  onClick={() => {
                    onSignOut();
                    handleClose();
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Sign out</div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.66, marginTop: '2px' }}>
                      Log out of Firebase account &amp; switch user
                    </div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '0.7rem', opacity: 0.62 }}>
                    LOGOUT
                  </span>
                </button>
              )}
            </div>
          )}

          {/* SUB-PANEL A: JISM (2 Modes Only + Multi-Section Colors) */}
          {subPanel === 'jism' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.72 }}>
                  Theme Mode (2 Modes Only)
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: '0.6rem' }}>
                  <button
                    type="button"
                    className="sidebar-footer-btn"
                    style={{
                      padding: '0.75rem',
                      borderColor: themeMode === 'light' ? '#5eead4' : 'var(--chat-border)'
                    }}
                    onClick={() => onSetThemeMode('light')}
                  >
                    <span>☀</span>
                    <span>Light Soft Mix</span>
                  </button>
                  <button
                    type="button"
                    className="sidebar-footer-btn"
                    style={{
                      padding: '0.75rem',
                      borderColor: themeMode === 'dark' ? '#5eead4' : 'var(--chat-border)'
                    }}
                    onClick={() => onSetThemeMode('dark')}
                  >
                    <span>☾</span>
                    <span>Dark Blue Vibe</span>
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--chat-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.75 }}>
                    Multi-Section Colors
                  </span>
                  <button
                    type="button"
                    onClick={onResetSectionColors}
                    style={{ background: 'none', border: 'none', color: '#5eead4', fontSize: '0.72rem', cursor: 'pointer' }}
                  >
                    Reset
                  </button>
                </div>

                {/* Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.76rem', opacity: 0.82 }}>Sidebar Tone</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                    {currentSwatches.sidebar.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`swatch-chip ${currentCustom.sidebar === val ? 'active' : ''}`}
                        style={{ background: val }}
                        onClick={() => onSetSectionColor('sidebar', val)}
                        aria-label={`Sidebar color ${val}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Header */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.76rem', opacity: 0.82 }}>Header Tone</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                    {currentSwatches.header.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`swatch-chip ${currentCustom.header === val ? 'active' : ''}`}
                        style={{ background: val }}
                        onClick={() => onSetSectionColor('header', val)}
                        aria-label={`Header color ${val}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Chat Panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.76rem', opacity: 0.82 }}>Chat Panel Base</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                    {currentSwatches.panel.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`swatch-chip ${currentCustom.panel === val && !bgImageUrl ? 'active' : ''}`}
                        style={{ background: val }}
                        onClick={() => {
                          onSetBgImage('');
                          onSetSectionColor('panel', val);
                        }}
                        aria-label="Chat panel gradient"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-PANEL B: BACKGROUND (5 Categories) */}
          {subPanel === 'background' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {[
                  { id: 'gradients', label: 'Gradients' },
                  { id: 'colors', label: 'Colors' },
                  { id: 'images', label: 'Images' },
                  { id: 'particles', label: 'Particles' },
                  { id: 'gallery', label: 'From Gallery' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`bg-tab-btn ${bgTab === tab.id ? 'active' : ''}`}
                    onClick={() => setBgTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 1. GRADIENTS */}
              {bgTab === 'gradients' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <p style={{ fontSize: '0.76rem', opacity: 0.72, margin: 0 }}>
                    Curated warm, cool &amp; aqua blush atmospheres
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: '0.65rem' }}>
                    {GRADIENT_PRESETS.map((g) => (
                      <button
                        key={g.name}
                        type="button"
                        onClick={() => {
                          onSetBgImage('');
                          onSetSectionColor('panel', g.css);
                          onToast?.(`Applied ${g.name}`);
                        }}
                        style={{
                          height: '78px',
                          borderRadius: '1rem',
                          padding: '0.55rem',
                          border: '1px solid var(--chat-border)',
                          background: g.css,
                          display: 'flex',
                          alignItems: 'flex-end',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: 'rgba(15, 20, 36, 0.55)',
                            color: '#f8fafc',
                            backdropFilter: 'blur(4px)'
                          }}
                        >
                          {g.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. COLORS (Pure color circles only — no text on circles) */}
              {bgTab === 'colors' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.76rem', opacity: 0.72, margin: 0 }}>
                    Pick a direct background shade
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', paddingTop: '0.25rem' }}>
                    {PURE_COLOR_CIRCLES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`pure-color-circle ${
                          !bgImageUrl && currentCustom.panel === hex ? 'active' : ''
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                        onClick={() => {
                          onSetBgImage('');
                          onSetSectionColor('panel', hex);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* 3. IMAGES */}
              {bgTab === 'images' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.76rem', opacity: 0.72, margin: 0 }}>
                    Preset scenes with adjustable dullness for crisp readability
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: '0.65rem' }}>
                    {PRESET_IMAGES.map((img) => (
                      <button
                        key={img.name}
                        type="button"
                        onClick={() => {
                          onSetBgImage(img.url);
                          onToast?.(`Wallpaper: ${img.name}`);
                        }}
                        style={{
                          height: '92px',
                          borderRadius: '1rem',
                          overflow: 'hidden',
                          position: 'relative',
                          border:
                            bgImageUrl === img.url
                              ? '2px solid #5eead4'
                              : '1px solid var(--chat-border)',
                          padding: 0,
                          cursor: 'pointer'
                        }}
                      >
                        <img
                          src={img.url}
                          alt={img.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '6px',
                            left: '6px',
                            fontSize: '0.65rem',
                            padding: '2px 6px',
                            borderRadius: '6px',
                            background: 'rgba(15, 20, 36, 0.7)',
                            color: '#f8fafc'
                          }}
                        >
                          {img.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. PARTICLES */}
              {bgTab === 'particles' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.76rem', opacity: 0.72, margin: 0 }}>
                    Ambient live particle layer over your workspace
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: '0.6rem' }}>
                    {PARTICLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onSetParticleMode(opt.id);
                          onToast?.(`Particles: ${opt.id}`);
                        }}
                        style={{
                          gridColumn: opt.id === 'none' ? '1 / -1' : 'auto',
                          padding: '0.75rem',
                          borderRadius: '0.9rem',
                          border:
                            particleMode === opt.id
                              ? '1px solid #5eead4'
                              : '1px solid var(--chat-border)',
                          background:
                            particleMode === opt.id
                              ? 'rgba(94, 234, 212, 0.12)'
                              : 'var(--chat-input-bg)',
                          color: 'var(--chat-ink)',
                          textAlign: 'left',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. FROM GALLERY */}
              {bgTab === 'gallery' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.76rem', opacity: 0.72, margin: 0 }}>
                    Upload a personal wallpaper from your device
                  </p>
                  <label
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '1.35rem 1rem',
                      borderRadius: '1rem',
                      border: '2px dashed var(--chat-border)',
                      background: 'var(--chat-input-bg)',
                      textAlign: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleGalleryUpload}
                      style={{ display: 'none' }}
                    />
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      Choose Image from Gallery
                    </div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.62 }}>
                      PNG, JPG, WebP supported locally
                    </div>
                  </label>
                </div>
              )}

              {/* Shared Dullness / Dimming Slider */}
              <div className="dullness-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span style={{ fontWeight: 600 }}>Background Dullness / Dim</span>
                  <span style={{ fontFamily: 'var(--font-code)', opacity: 0.78 }}>{bgDullness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="85"
                  value={bgDullness}
                  onChange={(e) => onSetBgDullness(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
