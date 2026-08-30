import React, { useState, useEffect } from 'react';
import DsaNotesCover from './components/DsaNotesCover';
import AuthModal from './components/AuthModal';
import RoomSelectModal from './components/RoomSelectModal';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import OnlineUsers from './components/OnlineUsers';
import CreateRoomModal from './components/CreateRoomModal';
import ImagePreviewModal from './components/ImagePreviewModal';
import SettingsModal from './components/SettingsModal';
import { playNotificationSound } from './utils/sound';
import { getSafeAvatarUrl } from './utils/avatar';
import {
  auth,
  rtdb,
  onAuthStateChanged,
  signOut,
  ref,
  onValue,
  set,
  remove,
  onDisconnect
} from './firebase';

// Exact Room Key Generator (Strict Case & Space Matching via Base64)
const getExactRoomKey = (roomId) => {
  try {
    return 'room_' + btoa(encodeURIComponent(roomId)).replace(/=/g, '');
  } catch (e) {
    return 'room_' + roomId;
  }
};

export default function App() {
  const [user, setUser] = useState(null);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [userNickname, setUserNickname] = useState('');
  
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Customization Settings State
  const [customTheme, setCustomTheme] = useState(() => {
    const saved = localStorage.getItem('chat_custom_theme');
    return saved ? JSON.parse(saved) : { colorPair: 'blue-green', pattern: 'romantic-dusk', customBgImage: '', bgDimming: 30, bgFit: 'cover', bgPosition: 'center' };
  });

  const [customAvatar, setCustomAvatar] = useState(() => {
    return localStorage.getItem('chat_custom_avatar') || null;
  });

  const [messages, setMessages] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeDMUser, setActiveDMUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});

  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [showOnlinePanel, setShowOnlinePanel] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileView, setMobileView] = useState('rooms'); // WhatsApp mobile navigation ('rooms' | 'chat')
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  // Optimized Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      if (authUser) {
        setUser(authUser);
        setShowAuthModal(false);
      } else {
        setUser(null);
        setCurrentRoomId(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-Time Firebase RTDB Sync (Messages & Room Presence)
  useEffect(() => {
    if (!currentRoomId || !userNickname) return;

    const exactRoomKey = getExactRoomKey(currentRoomId);
    const safeUserKey = (user?.uid || userNickname).replace(/[^a-zA-Z0-9_-]/g, '_');
    const avatarUrl = customAvatar || getSafeAvatarUrl(userNickname, user?.photoURL);

    // 1. Presence Sync
    const memberRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`);
    const allMembersRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members`);

    set(memberRef, {
      id: safeUserKey,
      username: userNickname,
      avatar: avatarUrl,
      joinedAt: Date.now()
    }).catch(err => console.warn('Presence set warning:', err));

    try {
      onDisconnect(memberRef).remove();
    } catch (e) {}

    const unsubscribeMembers = onValue(allMembersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const memberList = Object.keys(data).map((key) => ({
          id: key,
          username: data[key].username,
          avatar: data[key].avatar || getSafeAvatarUrl(data[key].username)
        }));
        setOnlineUsers(memberList);
      } else {
        setOnlineUsers([
          {
            id: safeUserKey,
            username: userNickname,
            avatar: avatarUrl
          }
        ]);
      }
    });

    // 2. Message Feed Real-Time Listener
    const rtdbMessagesRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages`);

    const unsubscribeRtdb = onValue(rtdbMessagesRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const fetchedList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key]
        }));
        setMessages(fetchedList);
      } else {
        setMessages([]);
      }
    });

    return () => {
      unsubscribeMembers();
      unsubscribeRtdb();
      try { remove(memberRef); } catch (e) {}
    };
  }, [currentRoomId, userNickname, user, customAvatar]);

  // Handle Joining Room
  const handleJoinSecretRoom = ({ roomId, nickname }) => {
    const cleanRoom = roomId.trim();
    const cleanNick = nickname.trim();
    if (!cleanRoom || !cleanNick) return;

    setShowRoomModal(false);
    setShowCreateRoomModal(false);

    setUserNickname(cleanNick);
    setCurrentRoomId(cleanRoom);
    setMobileView('chat');

    setRooms((prev) => {
      if (!prev.some((r) => r.id === cleanRoom)) {
        return [...prev, { id: cleanRoom, name: cleanRoom, description: 'Secret Room' }];
      }
      return prev;
    });
  };

  // Handle Sending Real-Time Message
  const handleSendMessage = async ({ text, file, replyTo }) => {
    if (!currentRoomId || (!text.trim() && !file)) return;

    const senderAvatar = customAvatar || getSafeAvatarUrl(userNickname, user?.photoURL);
    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgId = `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    const messagePayload = {
      id: msgId,
      senderId: user?.uid || userNickname,
      senderName: userNickname || 'User',
      senderAvatar,
      text: text ? text.trim() : '',
      file: file || null,
      replyTo: replyTo || null,
      timestamp: timestampStr,
      reactions: {}
    };

    const exactRoomKey = getExactRoomKey(currentRoomId);
    try {
      const rtdbMessagesRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${msgId}`);
      await set(rtdbMessagesRef, messagePayload);
      if (soundEnabled) playNotificationSound();
    } catch (err) {
      console.error('RTDB send error:', err);
    }
  };

  // Handle Real-Time Emoji Reaction Toggle
  const handleReactMessage = async (messageId, emoji) => {
    if (!currentRoomId || !userNickname) return;
    const exactRoomKey = getExactRoomKey(currentRoomId);
    const targetMsg = messages.find(m => m.id === messageId);
    if (!targetMsg) return;

    const currentReactions = targetMsg.reactions || {};
    const usersForEmoji = Array.isArray(currentReactions[emoji]) ? [...currentReactions[emoji]] : [];
    
    let updatedUsers;
    if (usersForEmoji.includes(userNickname)) {
      updatedUsers = usersForEmoji.filter(u => u !== userNickname);
    } else {
      updatedUsers = [...usersForEmoji, userNickname];
    }

    const updatedReactions = { ...currentReactions };
    if (updatedUsers.length > 0) {
      updatedReactions[emoji] = updatedUsers;
    } else {
      delete updatedReactions[emoji];
    }

    try {
      const reactionsRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${messageId}/reactions`);
      await set(reactionsRef, updatedReactions);
    } catch (err) {
      console.warn('Reaction update error:', err);
    }
  };

  // Handle Single Message Delete (One by One)
  const handleDeleteMessage = async (messageId) => {
    if (!currentRoomId || !messageId) return;

    setMessages((prev) => prev.filter((m) => m.id !== messageId));

    try {
      const exactRoomKey = getExactRoomKey(currentRoomId);
      const msgRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${messageId}`);
      await remove(msgRef);
    } catch (err) {
      console.warn('Delete message error:', err);
    }
  };

  // Handle Clear ALL Messages in Secret Room
  const handleClearAllMessages = async () => {
    if (!currentRoomId) return;

    const confirmed = window.confirm(`Are you sure you want to clear ALL messages in room "${currentRoomId}"? This action cannot be undone.`);
    if (!confirmed) return;

    setMessages([]);

    try {
      const exactRoomKey = getExactRoomKey(currentRoomId);
      const messagesRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages`);
      await remove(messagesRef);
    } catch (err) {
      console.warn('Clear all messages error:', err);
    }
  };

  const handleSaveTheme = (newTheme) => {
    setCustomTheme(newTheme);
    localStorage.setItem('chat_custom_theme', JSON.stringify(newTheme));
  };

  const handleSaveAvatar = (newAvatarUrl) => {
    setCustomAvatar(newAvatarUrl);
    localStorage.setItem('chat_custom_avatar', newAvatarUrl);
  };

  const handleLogout = async () => {
    if (currentRoomId && userNickname) {
      try {
        const exactRoomKey = getExactRoomKey(currentRoomId);
        const safeUserKey = (user?.uid || userNickname).replace(/[^a-zA-Z0-9_-]/g, '_');
        await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`));
      } catch (e) {}
    }
    await signOut(auth);
    setUser(null);
    setCurrentRoomId(null);
  };

  const activeRoom = rooms.find((r) => r.id === currentRoomId) || {
    id: currentRoomId,
    name: currentRoomId,
    description: 'Secret 2-Person Room'
  };

  const currentUserObj = {
    id: user?.uid || userNickname,
    username: userNickname || user?.email || 'User',
    avatar: customAvatar || getSafeAvatarUrl(userNickname, user?.photoURL)
  };

  // Compute Dynamic Theme CSS Variables (Swapped Pairs + Mood Gradients + Photo Position Adjustment)
  const getThemeStyle = () => {
    let selfBg = 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'; // Blue (sent)
    let selfText = '#ffffff';
    let otherBg = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'; // Green (received)
    let otherText = '#ffffff';

    if (customTheme.colorPair === 'grey-purple') {
      selfBg = 'linear-gradient(135deg, #475569 0%, #334155 100%)'; // Grey (sent)
      otherBg = 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'; // Purple (received)
    } else if (customTheme.colorPair === 'grey-green') {
      selfBg = 'linear-gradient(135deg, #475569 0%, #334155 100%)'; // Grey (sent)
      otherBg = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'; // Green (received)
    } else if (customTheme.colorPair === 'lightblue-darkblue') {
      selfBg = 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'; // Light Blue (sent)
      otherBg = 'linear-gradient(135deg, #1e3a8a 0%, #172554 100%)'; // Dark Blue (received)
    }

    // Patterns, Solid Colors & Mood Gradients
    const baseGradient = darkMode
      ? 'linear-gradient(135deg, #1e0b36 0%, #3b0742 40%, #170326 100%)'
      : 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 40%, #c7d2fe 100%)';
    let chatBg = baseGradient;
    const bgFit = customTheme.bgFit || 'cover';
    const bgPosition = customTheme.bgPosition || 'center';

    if (customTheme.pattern === 'custom-gallery' && customTheme.customBgImage) {
      chatBg = `url("${customTheme.customBgImage}") ${bgPosition}/${bgFit} no-repeat fixed`;
    } else if (customTheme.pattern === 'romantic-dusk' || !customTheme.pattern) {
      const heartPattern = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><text x="12" y="38" font-size="20" opacity="0.45">💖</text><text x="50" y="70" font-size="14" opacity="0.35">✨</text></svg>`);
      chatBg = `url("data:image/svg+xml,${heartPattern}") 0 0/80px 80px repeat, linear-gradient(135deg, #2e0854 0%, #4a0033 50%, #1a0022 100%)`;
    } else if (customTheme.pattern === 'moonlight-romance') {
      const starPattern = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70"><text x="10" y="32" font-size="16" opacity="0.45">💕</text><text x="42" y="60" font-size="14" opacity="0.35">⭐</text></svg>`);
      chatBg = `url("data:image/svg+xml,${starPattern}") 0 0/70px 70px repeat, radial-gradient(circle at 50% 30%, #4c1d95 0%, #1e1b4b 70%, #0f172a 100%)`;
    } else if (customTheme.pattern === 'night-aurora') {
      chatBg = `linear-gradient(135deg, #022c22 0%, #0f172a 50%, #030712 100%)`;
    } else if (customTheme.pattern === 'galaxy-night') {
      const galaxyPattern = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><text x="10" y="24" font-size="14" opacity="0.5">✨</text><text x="36" y="50" font-size="12" opacity="0.4">⭐</text></svg>`);
      chatBg = `url("data:image/svg+xml,${galaxyPattern}") 0 0/60px 60px repeat, radial-gradient(circle at 20% 20%, #311b92 0%, #0a0a23 70%, #000000 100%)`;
    } else if (customTheme.pattern === 'sunset-joy') {
      chatBg = `linear-gradient(135deg, #451a03 0%, #7c2d12 50%, #1e1b4b 100%)`;
    } else if (customTheme.pattern === 'tropical-fresh') {
      chatBg = `linear-gradient(135deg, #064e3b 0%, #0f766e 50%, #0f172a 100%)`;
    } else if (customTheme.pattern === 'solid-oled') {
      chatBg = '#000000';
    } else if (customTheme.pattern === 'flowers') {
      const flowerSvg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70"><text x="10" y="35" font-size="22">🌸</text><text x="40" y="62" font-size="18" opacity="0.6">🌺</text></svg>`);
      chatBg = `url("data:image/svg+xml,${flowerSvg}") 0 0/70px 70px repeat, ${baseGradient}`;
    } else if (customTheme.pattern === 'hearts') {
      const heartSvg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><text x="10" y="30" font-size="20">❤️</text><text x="35" y="52" font-size="16" opacity="0.65">💖</text></svg>`);
      chatBg = `url("data:image/svg+xml,${heartSvg}") 0 0/60px 60px repeat, ${baseGradient}`;
    } else if (customTheme.pattern === 'teddies') {
      const teddySvg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><text x="12" y="40" font-size="26">🧸</text><text x="50" y="70" font-size="18" opacity="0.7">⭐</text></svg>`);
      chatBg = `url("data:image/svg+xml,${teddySvg}") 0 0/80px 80px repeat, ${baseGradient}`;
    } else if (customTheme.pattern === 'grid') {
      const gridColor = darkMode ? '#334155' : '#cbd5e1';
      chatBg = `radial-gradient(${gridColor} 1px, transparent 1px) 0 0 / 16px 16px, ${baseGradient}`;
    }

    const dimmingVal = customTheme.bgDimming !== undefined ? customTheme.bgDimming : 30;

    return {
      '--msg-self-bg': selfBg,
      '--msg-self-text': selfText,
      '--msg-other-bg': otherBg,
      '--msg-other-text': otherText,
      '--bg-chat': chatBg,
      '--bg-dimming-opacity': `${dimmingVal / 100}`
    };
  };

  return (
    <div className={`app-container ${darkMode ? 'dark' : ''} ${mobileView === 'rooms' ? 'mobile-rooms-view' : 'mobile-chat-view'}`} style={getThemeStyle()}>
      {!currentRoomId ? (
        <>
          <DsaNotesCover onUnlockSecretRoom={() => {
            if (user) {
              setShowRoomModal(true);
            } else {
              setShowAuthModal(true);
            }
          }} />

          {showAuthModal && (
            <AuthModal
              onClose={() => setShowAuthModal(false)}
              onAuthSuccess={(authUser) => {
                setUser(authUser);
                setShowAuthModal(false);
                setShowRoomModal(true);
              }}
            />
          )}

          {showRoomModal && (
            <RoomSelectModal
              user={user}
              onJoinRoom={handleJoinSecretRoom}
            />
          )}
        </>
      ) : (
        <>
          {mobileOpen && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(4px)',
                zIndex: 45
              }}
              onClick={() => setMobileOpen(false)}
            />
          )}

          <Sidebar
            currentUser={currentUserObj}
            rooms={rooms}
            currentRoomId={currentRoomId}
            activeDMUser={activeDMUser}
            onlineUsers={onlineUsers}
            unreadCounts={unreadCounts}
            onSelectRoom={(roomId) => {
              setCurrentRoomId(roomId);
              setActiveDMUser(null);
              setMobileView('chat');
            }}
            onSelectDM={(dmUser) => {
              setActiveDMUser(dmUser);
              setMobileView('chat');
            }}
            onOpenCreateRoomModal={() => setShowCreateRoomModal(true)}
            onOpenSettings={() => setShowSettingsModal(true)}
            onLogout={handleLogout}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />

          <ChatArea
            activeRoom={activeRoom}
            activeDMUser={activeDMUser}
            messages={messages}
            currentUser={currentUserObj}
            typingUsers={typingUsers}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled(!soundEnabled)}
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode(!darkMode)}
            showOnlinePanel={showOnlinePanel}
            onToggleOnlinePanel={() => setShowOnlinePanel(!showOnlinePanel)}
            onToggleMobileSidebar={() => setMobileOpen(!mobileOpen)}
            onBackToRooms={() => setMobileView('rooms')}
            onOpenSettings={() => setShowSettingsModal(true)}
            onSendMessage={handleSendMessage}
            onTypingStart={() => {}}
            onTypingStop={() => {}}
            onReactMessage={handleReactMessage}
            onDeleteMessage={handleDeleteMessage}
            onClearAllMessages={handleClearAllMessages}
            onImageClick={(url) => setPreviewImageUrl(url)}
          />

          {showOnlinePanel && (
            <>
              <div
                className="mobile-online-backdrop"
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.6)',
                  backdropFilter: 'blur(4px)',
                  zIndex: 45
                }}
                onClick={() => setShowOnlinePanel(false)}
              />
              <OnlineUsers
                onlineUsers={onlineUsers}
                currentUser={currentUserObj}
                onSelectDM={(dmUser) => {
                  setActiveDMUser(dmUser);
                  setShowOnlinePanel(false);
                }}
                isOpen={showOnlinePanel}
              />
            </>
          )}

          {showCreateRoomModal && (
            <CreateRoomModal
              onClose={() => setShowCreateRoomModal(false)}
              onCreateRoom={({ name }) => handleJoinSecretRoom({ roomId: name, nickname: userNickname })}
            />
          )}

          {showSettingsModal && (
            <SettingsModal
              currentTheme={customTheme}
              currentUser={currentUserObj}
              onSaveTheme={handleSaveTheme}
              onSaveAvatar={handleSaveAvatar}
              onClose={() => setShowSettingsModal(false)}
            />
          )}

          {previewImageUrl && (
            <ImagePreviewModal
              imageUrl={previewImageUrl}
              onClose={() => setPreviewImageUrl(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
