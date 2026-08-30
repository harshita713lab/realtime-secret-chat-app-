import React, { useState, useRef } from 'react';
import { Settings, X, Palette, Image as ImageIcon, User, Check, Sparkles, Eye, Move, Heart, Moon, Sun, Flame } from 'lucide-react';

const EXACT_COLOR_PAIRS = [
  {
    id: 'blue-green',
    name: '🔵 Blue (Sent) & 🟢 Green (Received)',
    selfBg: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    selfText: '#ffffff',
    otherBg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    otherText: '#ffffff'
  },
  {
    id: 'grey-purple',
    name: '🩶 Grey (Sent) & 🟣 Purple (Received)',
    selfBg: 'linear-gradient(135deg, #475569 0%, #334155 100%)',
    selfText: '#ffffff',
    otherBg: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    otherText: '#ffffff'
  },
  {
    id: 'grey-green',
    name: '🩶 Grey (Sent) & 🟢 Green (Received)',
    selfBg: 'linear-gradient(135deg, #475569 0%, #334155 100%)',
    selfText: '#ffffff',
    otherBg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    otherText: '#ffffff'
  },
  {
    id: 'lightblue-darkblue',
    name: '🩵 Light Blue (Sent) & 🔵 Dark Blue (Received)',
    selfBg: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    selfText: '#ffffff',
    otherBg: 'linear-gradient(135deg, #1e3a8a 0%, #172554 100%)',
    otherText: '#ffffff'
  }
];

const MOOD_BACKGROUNDS = [
  // Romantic Moods
  { id: 'romantic-dusk', name: '💖 Romantic Rose Dusk (Gradient)', mood: 'Romantic', icon: '💖' },
  { id: 'moonlight-romance', name: '💕 Moonlight Romance (Gradient)', mood: 'Romantic', icon: '💕' },
  
  // Night Moods
  { id: 'night-aurora', name: '🌙 Midnight Aurora (Night Gradient)', mood: 'Night', icon: '🌙' },
  { id: 'galaxy-night', name: '🌌 Deep Galaxy Stars (Night Gradient)', mood: 'Night', icon: '🌌' },
  
  // Happy & Energetic Moods
  { id: 'sunset-joy', name: '🌅 Sunset Sunburst (Happy Gradient)', mood: 'Happy', icon: '🌅' },
  { id: 'tropical-fresh', name: '🌿 Tropical Mint (Happy Gradient)', mood: 'Happy', icon: '🌿' },

  // Pattern Doodles
  { id: 'flowers', name: '🌸 Flowers & Blossoms Pattern', mood: 'Pattern', icon: '🌸' },
  { id: 'hearts', name: '❤️ Hearts & Love Doodles', mood: 'Pattern', icon: '❤️' },
  { id: 'teddies', name: '🧸 Teddy Bears & Stars Pattern', mood: 'Pattern', icon: '🧸' },
  { id: 'grid', name: '⚡ Tech Grid Pattern', mood: 'Pattern', icon: '⚡' },
  
  // Solid Colors & Gallery Upload
  { id: 'default', name: '🌌 Classic Dark Slate (Solid)', mood: 'Solid', icon: '🌌' },
  { id: 'solid-oled', name: '🖤 OLED Pure Pitch Black (Solid)', mood: 'Solid', icon: '🖤' },
  { id: 'custom-gallery', name: '🖼️ Custom Gallery Photo Upload', mood: 'Custom', icon: '🖼️' }
];

const PRESET_AVATARS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Harshita',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Harshita',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Chloe',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Robot_99',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber'
];

export default function SettingsModal({
  currentTheme,
  currentUser,
  onSaveTheme,
  onSaveAvatar,
  onClose
}) {
  const [selectedColorPair, setSelectedColorPair] = useState(currentTheme?.colorPair || 'blue-green');
  const [selectedPattern, setSelectedPattern] = useState(currentTheme?.pattern || 'romantic-dusk');
  const [customBgImage, setCustomBgImage] = useState(currentTheme?.customBgImage || '');
  const [bgDimming, setBgDimming] = useState(currentTheme?.bgDimming !== undefined ? currentTheme.bgDimming : 30);
  const [bgFit, setBgFit] = useState(currentTheme?.bgFit || 'cover');
  const [bgPosition, setBgPosition] = useState(currentTheme?.bgPosition || 'center');

  const [selectedAvatar, setSelectedAvatar] = useState(currentUser?.avatar || PRESET_AVATARS[0]);
  const [customAvatarInput, setCustomAvatarInput] = useState('');
  
  const galleryInputRef = useRef(null);

  const handleGalleryUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setCustomBgImage(reader.result);
      setSelectedPattern('custom-gallery');
    };
    reader.readAsDataURL(file);
  };

  const activeColorPairObj = EXACT_COLOR_PAIRS.find(p => p.id === selectedColorPair) || EXACT_COLOR_PAIRS[0];

  const handleApply = () => {
    onSaveTheme({
      colorPair: selectedColorPair,
      pattern: selectedPattern,
      customBgImage: customBgImage,
      bgDimming: bgDimming,
      bgFit: bgFit,
      bgPosition: bgPosition
    });

    if (customAvatarInput.trim()) {
      onSaveAvatar(customAvatarInput.trim());
    } else {
      onSaveAvatar(selectedAvatar);
    }

    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ maxWidth: '580px', padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="brand-icon" style={{ width: '36px', height: '36px' }}>
              <Settings size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>Chat Customization Studio</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Romantic, Night & Happy Mood Gradients + Gallery Wallpapers</p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} title="Close Settings">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '68vh', overflowY: 'auto', paddingRight: '4px' }}>
          
          {/* Section 1: Exact Swapped Color Pairs (Sent = Color 1, Received = Color 2) */}
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
              <Palette size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>Message Bubble Colors (Sent & Received Pairs - White Text)</span>
            </label>
            <div className="settings-color-grid">
              {EXACT_COLOR_PAIRS.map((pair) => {
                const isSelected = selectedColorPair === pair.id;
                return (
                  <div
                    key={pair.id}
                    onClick={() => setSelectedColorPair(pair.id)}
                    style={{
                      padding: '0.85rem',
                      borderRadius: '14px',
                      backgroundColor: 'var(--bg-input)',
                      border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.6rem',
                      boxShadow: isSelected ? '0 0 0 2px var(--accent-primary)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700 }}>
                      <span>{pair.name}</span>
                      {isSelected && <Check size={16} style={{ color: 'var(--accent-primary)' }} />}
                    </div>

                    {/* Preview Sent & Received Bubbles */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <div style={{ flex: 1, padding: '6px 10px', borderRadius: '10px', background: pair.selfBg, color: '#ffffff', fontSize: '0.725rem', fontWeight: 700, textAlign: 'right' }}>
                        Sent (White)
                      </div>
                      <div style={{ flex: 1, padding: '6px 10px', borderRadius: '10px', background: pair.otherBg, color: '#ffffff', fontSize: '0.725rem', fontWeight: 700 }}>
                        Received (White)
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Mood & Gradient Backgrounds */}
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
              <ImageIcon size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>Mood Gradients (Romantic 💖, Night 🌙, Happy 🌅) & Gallery Photo</span>
            </label>
            
            <div className="settings-mood-grid">
              {MOOD_BACKGROUNDS.map((pat) => {
                const isSelected = selectedPattern === pat.id;
                return (
                  <div
                    key={pat.id}
                    onClick={() => {
                      if (pat.id === 'custom-gallery') {
                        galleryInputRef.current?.click();
                      } else {
                        setSelectedPattern(pat.id);
                      }
                    }}
                    style={{
                      padding: '0.75rem 0.85rem',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-input)',
                      border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: 'var(--text-primary)'
                    }}
                  >
                    <span>{pat.name}</span>
                    {isSelected && <Check size={16} style={{ color: 'var(--accent-primary)' }} />}
                  </div>
                );
              })}
            </div>

            {/* Hidden File Input for Device Gallery Photo Upload */}
            <input
              type="file"
              ref={galleryInputRef}
              accept="image/*"
              onChange={handleGalleryUpload}
              style={{ display: 'none' }}
            />

            {/* Live Wallpaper Preview & Photo Controls */}
            <div style={{ padding: '1rem', borderRadius: '16px', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.825rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Eye size={16} style={{ color: 'var(--accent-primary)' }} />
                  Live Chat Wallpaper Studio
                </span>
                {selectedPattern === 'custom-gallery' && (
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="btn-secondary-action"
                    style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                  >
                    Choose Photo from Gallery
                  </button>
                )}
              </div>

              {/* Live Preview Window */}
              <div
                style={{
                  height: '150px',
                  borderRadius: '12px',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  padding: '1rem',
                  gap: '0.5rem',
                  background: selectedPattern === 'custom-gallery' && customBgImage
                    ? `url("${customBgImage}") ${bgPosition}/${bgFit} no-repeat`
                    : selectedPattern === 'romantic-dusk'
                    ? 'linear-gradient(135deg, #2e0854 0%, #4a0033 50%, #1a0022 100%)'
                    : selectedPattern === 'moonlight-romance'
                    ? 'radial-gradient(circle at 50% 30%, #4c1d95 0%, #1e1b4b 70%, #0f172a 100%)'
                    : selectedPattern === 'night-aurora'
                    ? 'linear-gradient(135deg, #022c22 0%, #0f172a 50%, #030712 100%)'
                    : selectedPattern === 'galaxy-night'
                    ? 'radial-gradient(circle at 20% 20%, #311b92 0%, #0a0a23 70%, #000000 100%)'
                    : selectedPattern === 'sunset-joy'
                    ? 'linear-gradient(135deg, #451a03 0%, #7c2d12 50%, #1e1b4b 100%)'
                    : selectedPattern === 'tropical-fresh'
                    ? 'linear-gradient(135deg, #064e3b 0%, #0f766e 50%, #0f172a 100%)'
                    : '#0f172a',
                  boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)'
                }}
              >
                {/* Dimming Overlay Layer */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: `rgba(15, 23, 42, ${bgDimming / 100})`,
                    pointerEvents: 'none'
                  }}
                />

                {/* Sample Sent & Received Messages */}
                <div style={{ zIndex: 2, alignSelf: 'flex-start', background: activeColorPairObj.otherBg, color: '#ffffff', padding: '6px 12px', borderRadius: '12px', fontSize: '0.775rem', fontWeight: 600, maxWidth: '70%' }}>
                  Received message (White text)
                </div>
                <div style={{ zIndex: 2, alignSelf: 'flex-end', background: activeColorPairObj.selfBg, color: '#ffffff', padding: '6px 12px', borderRadius: '12px', fontSize: '0.775rem', fontWeight: 600, maxWidth: '70%' }}>
                  Sent message (White text)
                </div>
              </div>

              {/* Controls */}
              <div className="settings-controls-grid">
                <div>
                  <label style={{ color: 'var(--text-muted)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Move size={12} />
                    Photo Focus Position
                  </label>
                  <select
                    className="form-input"
                    value={bgPosition}
                    onChange={(e) => setBgPosition(e.target.value)}
                    style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                  >
                    <option value="center">Center (Middle)</option>
                    <option value="top">Top Focus (Upper Part)</option>
                    <option value="bottom">Bottom Focus (Lower Part)</option>
                    <option value="left">Left Focus</option>
                    <option value="right">Right Focus</option>
                  </select>
                </div>

                <div>
                  <label style={{ color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Photo Fit Mode</label>
                  <select
                    className="form-input"
                    value={bgFit}
                    onChange={(e) => setBgFit(e.target.value)}
                    style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                  >
                    <option value="cover">Auto Fit (Cover Screen)</option>
                    <option value="contain">Contain (Keep Ratio)</option>
                    <option value="100% 100%">Stretch Fill</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    <span>Dimming Tint</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{bgDimming}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    value={bgDimming}
                    onChange={(e) => setBgDimming(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Profile Avatar Selector */}
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
              <User size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>Choose Profile Avatar</span>
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {PRESET_AVATARS.map((url, idx) => {
                const isSelected = selectedAvatar === url && !customAvatarInput.trim();
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedAvatar(url);
                      setCustomAvatarInput('');
                    }}
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      padding: '2px',
                      border: isSelected ? '3px solid var(--accent-primary)' : '2px solid transparent',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      flexShrink: 0
                    }}
                  >
                    <img src={url} alt="Preset Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '0.6rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Or paste custom avatar URL..."
                value={customAvatarInput}
                onChange={(e) => setCustomAvatarInput(e.target.value)}
                style={{ fontSize: '0.825rem' }}
              />
            </div>
          </div>

        </div>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
          <button
            type="button"
            className="btn-secondary-action"
            onClick={onClose}
            style={{ flex: 1, padding: '0.65rem' }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary-action"
            onClick={handleApply}
            style={{ flex: 1, padding: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <Sparkles size={16} />
            <span>Apply Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
