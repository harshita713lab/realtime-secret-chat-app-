import React, { useState } from 'react';
import { Lock, ArrowRight, ShieldCheck, AlertCircle, Users } from 'lucide-react';
import { rtdb, ref, get } from '../firebase';

const getExactRoomKey = (roomId) => {
  try {
    return 'room_' + btoa(encodeURIComponent(roomId)).replace(/=/g, '');
  } catch (e) {
    return 'room_' + roomId;
  }
};

export default function RoomSelectModal({ user, onJoinRoom }) {
  const [roomName, setRoomName] = useState('');
  const [nickname, setNickname] = useState(
    user?.displayName || user?.email?.split('@')[0] || user?.phoneNumber || 'User_' + Math.floor(Math.random() * 1000)
  );
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rawRoom = roomName; // Exact room name string preserved
    const cleanNick = nickname.trim();

    if (!rawRoom || !cleanNick) {
      setError('Please enter both display nickname and secret room name.');
      return;
    }
    setError('');
    setChecking(true);

    const exactRoomKey = getExactRoomKey(rawRoom);
    const currentUserId = user?.uid || cleanNick;

    try {
      // Check 2-Person Room Capacity in Realtime Database
      const membersRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members`);
      const snapshot = await get(membersRef);

      if (snapshot.exists()) {
        const membersData = snapshot.val();
        const memberList = Object.keys(membersData).map(k => ({
          id: k,
          username: membersData[k].username
        }));

        const isAlreadyMember = memberList.some(m => m.id === (user?.uid || cleanNick) || m.username === cleanNick);

        if (!isAlreadyMember && memberList.length >= 2) {
          setError(`❌ Room "${rawRoom}" is FULL! Maximum 2 people allowed per secret room. Please try another room name.`);
          setChecking(false);
          return;
        }
      }

      onJoinRoom({
        roomId: rawRoom,
        nickname: cleanNick
      });
    } catch (err) {
      console.warn('Capacity check warning:', err);
      // Fallback local check if offline
      const localRoomKey = `room_members_${exactRoomKey}`;
      const existingMembers = JSON.parse(localStorage.getItem(localRoomKey) || '[]');
      const isMember = existingMembers.some(m => m.username === cleanNick);

      if (!isMember && existingMembers.length >= 2) {
        setError(`❌ Room "${rawRoom}" is FULL! Maximum 2 people allowed per secret room.`);
        setChecking(false);
        return;
      }

      if (!isMember) {
        existingMembers.push({ username: cleanNick, joinedAt: Date.now() });
        localStorage.setItem(localRoomKey, JSON.stringify(existingMembers));
      }

      onJoinRoom({
        roomId: rawRoom,
        nickname: cleanNick
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ maxWidth: '440px' }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div className="brand-icon" style={{ width: '48px', height: '48px' }}>
            <Lock size={24} />
          </div>
          <h2 className="modal-header-title">Enter Secret Room Passcode</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Enter the exact room name. Maximum 2 people allowed per room!
          </p>
        </div>

        {error && (
          <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label">Display Nickname</label>
            <input
              type="text"
              className="form-input"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              maxLength={20}
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Secret Room Name</span>
              <span style={{ fontSize: '0.725rem', color: 'var(--accent-primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Users size={12} />
                Max 2 People Limit
              </span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. DSA_Study_Room_99"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', fontSize: '0.775rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <ShieldCheck size={16} style={{ color: '#22c55e', flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Note:</strong> Exact casing, spaces, and characters are matched. A room closes once 2 members join.
            </span>
          </div>

          <button
            type="submit"
            className="btn-primary-action"
            disabled={checking}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <span>{checking ? 'Checking Room Capacity...' : 'Enter Secret 2-Person Room'}</span>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
