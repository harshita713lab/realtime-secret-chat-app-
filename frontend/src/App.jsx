import React, { useState, useEffect, useRef, useCallback } from 'react';
import DsaNotesCover from './components/DsaNotesCover';
import StealthGateModal from './components/StealthGateModal';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import OnlineUsers from './components/OnlineUsers';
import SettingsDrawer from './components/SettingsDrawer';
import ImagePreviewModal from './components/ImagePreviewModal';
import { playNotificationSound } from './utils/sound';
import {
  auth,
  rtdb,
  onAuthStateChanged,
  ref,
  onValue,
  set,
  update,
  remove,
  onDisconnect
} from './firebase';
import {
  getExactRoomKey,
  encryptPayload,
  decryptPayload,
  sanitizeText,
  sanitizeRoomName,
  formatDateHeader,
  formatTimeShort
} from './utils/security';

const DEFAULT_ROOMS = [
  {
    id: 'dp-grinders',
    name: 'dp-grinders',
    person: '@aanya',
    initials: 'DP',
    lastPreview: 'Clean. Let’s review Dijkstra + binary lifting before tonight’s mock.',
    lastTime: '10:42'
  },
  {
    id: 'graph-theory',
    name: 'graph-theory',
    person: '@kabir',
    initials: 'GT',
    lastPreview: 'Tarjan’s bridge-finding algorithm uses discovery time and low-link values.',
    lastTime: '09:15'
  },
  {
    id: 'private-scratchpad',
    name: 'private-scratchpad',
    person: 'Self',
    initials: 'PS',
    lastPreview: 'Press Esc anytime to snap back to the DSA Monograph front page.',
    lastTime: '08:00'
  }
];

const SEEDED_MESSAGES = {
  'dp-grinders': [
    {
      id: 'seed-m1',
      createdAt: Date.now() - 86400000,
      dateLabel: 'Yesterday',
      direction: 'udr',
      senderId: 'peer_aanya',
      senderName: '@aanya',
      text: 'Did you optimize the 0/1 Knapsack memory down to a single 1D array yet?',
      time: '21:14',
      reactions: { '🧠': ['you'] }
    },
    {
      id: 'seed-m2',
      createdAt: Date.now() - 86200000,
      dateLabel: 'Yesterday',
      direction: 'idr',
      senderId: 'self',
      senderName: 'You',
      text: 'Yes! Iterating capacity backwards from W down to weight[i] keeps previous row states intact in O(W) space.',
      time: '21:17',
      reactions: { '🔥': ['@aanya'] }
    },
    {
      id: 'seed-m3',
      createdAt: Date.now() - 3600000,
      dateLabel: 'Today',
      direction: 'udr',
      senderId: 'peer_aanya',
      senderName: '@aanya',
      text: 'Clean. Let’s review Dijkstra + binary lifting before tonight’s mock.',
      time: '10:42',
      reactions: {}
    }
  ],
  'graph-theory': [
    {
      id: 'seed-g1',
      createdAt: Date.now() - 7200000,
      dateLabel: 'Today',
      direction: 'udr',
      senderId: 'peer_kabir',
      senderName: '@kabir',
      text: 'Tarjan’s bridge-finding algorithm uses discovery time and low-link values in one DFS pass.',
      time: '09:15',
      reactions: { '✅': ['you'] }
    }
  ],
  'private-scratchpad': [
    {
      id: 'seed-s1',
      createdAt: Date.now() - 10800000,
      dateLabel: 'Today',
      direction: 'idr',
      senderId: 'self',
      senderName: 'You',
      text: 'Remember: Press Esc anytime to snap back to the DSA Monograph front page.',
      time: '08:00',
      reactions: {}
    }
  ]
};

const APPEARANCE_STORAGE_KEY = 'codex_workspace_appearance_v1';
const ROOMS_STORAGE_KEY = 'codex_connected_rooms_v1';
const IDLE_LOCK_MS = 10 * 60 * 1000;

export default function App() {
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}');
      return saved.themeMode === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [sectionColors, setSectionColors] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}');
      return (
        saved.sectionColors || {
          light: { sidebar: '', header: '', panel: '' },
          dark: { sidebar: '', header: '', panel: '' }
        }
      );
    } catch {
      return {
        light: { sidebar: '', header: '', panel: '' },
        dark: { sidebar: '', header: '', panel: '' }
      };
    }
  });

  const [particleMode, setParticleMode] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}');
      return saved.particleMode || 'stars';
    } catch {
      return 'stars';
    }
  });

  const [bgImageUrl, setBgImageUrl] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}');
      return saved.bgImageUrl || '';
    } catch {
      return '';
    }
  });

  const [bgDullness, setBgDullness] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || '{}');
      return typeof saved.bgDullness === 'number' ? saved.bgDullness : 25;
    } catch {
      return 25;
    }
  });

  const [firebaseUser, setFirebaseUser] = useState(null);
  const [identity, setIdentity] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('codex_stealth_identity') || 'null');
    } catch {
      return null;
    }
  });

  // View state: stays on stealth DSA notes until PIN-verified
  const [isGateOpen, setIsGateOpen] = useState(false);
  const [isWorkspaceUnlocked, setIsWorkspaceUnlocked] = useState(false);

  const [rooms, setRooms] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ROOMS_STORAGE_KEY) || 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_ROOMS;
    } catch {
      return DEFAULT_ROOMS;
    }
  });
  const [activeRoomId, setActiveRoomId] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ROOMS_STORAGE_KEY) || 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved[0].id : DEFAULT_ROOMS[0].id;
    } catch {
      return DEFAULT_ROOMS[0].id;
    }
  });

  // Per-room message cache (populated by RTDB + local fallback)
  const [messagesByRoom, setMessagesByRoom] = useState(SEEDED_MESSAGES);
  const [roomMembers, setRoomMembers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [roomPresenceMap, setRoomPresenceMap] = useState({});
  const [unreadCounts, setUnreadCounts] = useState({});

  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const toastTimerRef = useRef(null);
  const idleTimerRef = useRef(null);
  const memberRefPath = useRef(null);
  const typingRefPath = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2200);
  }, []);

  // Sync HTML data-theme (Light & Dark only) + persist appearance settings
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    try {
      localStorage.setItem(
        APPEARANCE_STORAGE_KEY,
        JSON.stringify({
          themeMode,
          sectionColors,
          particleMode,
          bgImageUrl,
          bgDullness
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [themeMode, sectionColors, particleMode, bgImageUrl, bgDullness]);

  // Persist connected rooms list
  useEffect(() => {
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(rooms));
    } catch {
      // ignore
    }
  }, [rooms]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (authUser) => {
      setFirebaseUser(authUser || null);
    });
    return () => unsub();
  }, []);

  // Quick Escape / Lock Workspace (Notes (Esc) or Escape key or Idle timeout)
  const handleQuickReturnAndLock = useCallback(async () => {
    // Mark user offline with lastSeen and clear typing indicator before hiding workspace
    if (typingRefPath.current) {
      try {
        await remove(typingRefPath.current);
      } catch {
        // ignore
      }
    }
    if (memberRefPath.current && identity) {
      try {
        await update(memberRefPath.current, {
          status: 'offline',
          lastSeen: Date.now()
        });
      } catch {
        // ignore
      }
    }

    setIsGateOpen(false);
    setShowSettingsDrawer(false);
    setShowMembersPanel(false);
    setMobileSidebarOpen(false);
    setIsWorkspaceUnlocked(false);
    setTypingUsers([]);
  }, [identity]);

  // Global Escape key handler
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && (isWorkspaceUnlocked || isGateOpen)) {
        e.preventDefault();
        handleQuickReturnAndLock();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWorkspaceUnlocked, isGateOpen, handleQuickReturnAndLock]);

  // Idle timeout lock when inside workspace
  useEffect(() => {
    if (!isWorkspaceUnlocked) return;
    const resetIdle = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        handleQuickReturnAndLock();
      }, IDLE_LOCK_MS);
    };

    const events = ['mousemove', 'keydown', 'pointerdown'];
    events.forEach((ev) => window.addEventListener(ev, resetIdle));
    resetIdle();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [isWorkspaceUnlocked, handleQuickReturnAndLock]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];

  // Real-time Firebase RTDB Sync: Presence (Online/Offline + Last Seen), Typing Indicator & Encrypted Messages
  useEffect(() => {
    if (!isWorkspaceUnlocked || !activeRoom || !identity?.username) return;

    const exactRoomKey = getExactRoomKey(activeRoom.name);
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');

    const memberRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`);
    const allMembersRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members`);
    const typingRef = ref(rtdb, `secret_rooms/${exactRoomKey}/typing/${safeUserKey}`);
    const allTypingRef = ref(rtdb, `secret_rooms/${exactRoomKey}/typing`);
    const messagesRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages`);

    memberRefPath.current = memberRef;
    typingRefPath.current = typingRef;

    // 1. Set Online Presence + OnDisconnect Offline with Last Seen
    set(memberRef, {
      id: safeUserKey,
      uid: identity.uid,
      username: identity.username,
      status: 'online',
      lastSeen: Date.now()
    }).catch(() => {});

    try {
      onDisconnect(memberRef).update({
        status: 'offline',
        lastSeen: Date.now()
      });
      onDisconnect(typingRef).remove();
    } catch {
      // ignore
    }

    // 2. Listen to Room Members (Online & Offline + Last Seen)
    const unsubMembers = onValue(allMembersRef, (snapshot) => {
      if (!snapshot.exists()) {
        setRoomMembers([
          {
            id: safeUserKey,
            username: identity.username,
            status: 'online',
            lastSeen: Date.now()
          }
        ]);
        return;
      }

      const data = snapshot.val();
      const list = Object.keys(data).map((k) => ({
        id: k,
        username: data[k].username || k,
        status: data[k].status || 'online',
        lastSeen: data[k].lastSeen || Date.now()
      }));
      setRoomMembers(list);

      const peersOnline = list.some(
        (m) => m.id !== safeUserKey && m.status === 'online'
      );
      setRoomPresenceMap((prev) => ({
        ...prev,
        [activeRoom.id]: {
          ...prev[activeRoom.id],
          anyPeerOnline: peersOnline
        }
      }));
    });

    // 3. Listen to Live Typing Indicators
    const unsubTyping = onValue(allTypingRef, (snapshot) => {
      if (!snapshot.exists()) {
        setTypingUsers([]);
        setRoomPresenceMap((prev) => ({
          ...prev,
          [activeRoom.id]: {
            ...prev[activeRoom.id],
            typingLabel: ''
          }
        }));
        return;
      }

      const data = snapshot.val();
      const now = Date.now();
      const activeTypers = Object.keys(data)
        .filter((k) => {
          if (k === safeUserKey) return false;
          const entry = data[k];
          return entry?.isTyping && now - (entry.updatedAt || 0) < 5000;
        })
        .map((k) => data[k].username);

      setTypingUsers(activeTypers);
      setRoomPresenceMap((prev) => ({
        ...prev,
        [activeRoom.id]: {
          ...prev[activeRoom.id],
          typingLabel:
            activeTypers.length > 0
              ? `${activeTypers.map((u) => `@${u}`).join(', ')} is typing...`
              : ''
        }
      }));
    });

    // 4. Listen & Decrypt Room Messages
    let cancelled = false;
    const unsubMessages = onValue(messagesRef, async (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.val();
      const keys = Object.keys(data);

      const decryptedList = await Promise.all(
        keys.map(async (k) => {
          const item = data[k];
          if (item?.encrypted) {
            const plain = await decryptPayload(item.encrypted, exactRoomKey);
            if (!plain) return null;
            return {
              id: k,
              ...plain,
              reactions: item.reactions || plain.reactions || {}
            };
          }
          return {
            id: k,
            ...item
          };
        })
      );

      if (cancelled) return;
      const cleanList = decryptedList
        .filter(Boolean)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      setMessagesByRoom((prev) => ({
        ...prev,
        [activeRoom.id]: cleanList
      }));

      const last = cleanList[cleanList.length - 1];
      if (last) {
        setRooms((prev) =>
          prev.map((r) =>
            r.id === activeRoom.id
              ? {
                  ...r,
                  lastPreview: last.isCharacter
                    ? `${last.character} Animated character`
                    : last.text || (last.file ? 'Attachment' : ''),
                  lastTime: last.time || r.lastTime
                }
              : r
          )
        );
      }
    });

    return () => {
      cancelled = true;
      unsubMembers();
      unsubTyping();
      unsubMessages();
      try {
        remove(typingRef);
        update(memberRef, { status: 'offline', lastSeen: Date.now() });
      } catch {
        // ignore
      }
    };
  }, [isWorkspaceUnlocked, activeRoom?.id, activeRoom?.name, identity]);

  // Toggle Light/Dark Mode (2 modes only)
  const handleToggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'light' && particleMode === 'stars') setParticleMode('bubbles');
      if (next === 'dark' && particleMode === 'bubbles') setParticleMode('stars');
      return next;
    });
  };

  const handleSetThemeMode = (mode) => {
    const next = mode === 'light' ? 'light' : 'dark';
    setThemeMode(next);
    if (next === 'light' && particleMode === 'stars') setParticleMode('bubbles');
    if (next === 'dark' && particleMode === 'bubbles') setParticleMode('stars');
  };

  const handleSetSectionColor = (section, val) => {
    setSectionColors((prev) => ({
      ...prev,
      [themeMode]: {
        ...prev[themeMode],
        [section]: val
      }
    }));
  };

  const handleResetSectionColors = () => {
    setSectionColors((prev) => ({
      ...prev,
      [themeMode]: { sidebar: '', header: '', panel: '' }
    }));
    showToast('Section colors reset');
  };

  // Connect or create a shared room by exact roomName + optional personName
  const handleConnectRoom = ({ roomName, personName }) => {
    const cleanName = sanitizeRoomName(roomName);
    if (!cleanName) return;

    const existing = rooms.find((r) => r.name === cleanName);
    if (existing) {
      if (personName) {
        setRooms((prev) =>
          prev.map((r) => (r.id === existing.id ? { ...r, person: personName } : r))
        );
      }
      setActiveRoomId(existing.id);
      showToast(`Joined room #${cleanName}`);
      return;
    }

    const newRoom = {
      id: getExactRoomKey(cleanName),
      name: cleanName,
      person: personName || '',
      initials: cleanName.slice(0, 2).toUpperCase(),
      lastPreview: personName ? `Connected with ${personName}` : 'Shared room connected',
      lastTime: formatTimeShort()
    };

    setRooms((prev) => [newRoom, ...prev]);
    setMessagesByRoom((prev) => ({
      ...prev,
      [newRoom.id]: prev[newRoom.id] || []
    }));
    setActiveRoomId(newRoom.id);
    showToast(`Connected to #${cleanName}`);
  };

  // Typing Handlers (1800ms debounce handled in MessageInput)
  const handleTypingStart = useCallback(() => {
    if (!typingRefPath.current || !identity?.username) return;
    set(typingRefPath.current, {
      username: identity.username,
      isTyping: true,
      updatedAt: Date.now()
    }).catch(() => {});
  }, [identity]);

  const handleTypingStop = useCallback(() => {
    if (!typingRefPath.current) return;
    remove(typingRefPath.current).catch(() => {});
  }, []);

  // Send Encrypted Message or Animated Character
  const handleSendMessage = async ({ text, file, replyTo, isCharacter, character }) => {
    if (!activeRoom || !identity) return;
    const cleanText = sanitizeText(text || '');
    if (!cleanText && !file && !isCharacter) return;

    const now = Date.now();
    const msgId = `msg_${now}_${Math.floor(Math.random() * 10000)}`;
    const payload = {
      id: msgId,
      createdAt: now,
      dateLabel: formatDateHeader(now),
      time: formatTimeShort(now),
      senderId: identity.uid,
      senderName: identity.username,
      direction: 'idr',
      text: cleanText,
      file: file || null,
      replyTo: replyTo || null,
      isCharacter: Boolean(isCharacter),
      character: character || null,
      reactions: {}
    };

    // Optimistic local state update
    setMessagesByRoom((prev) => ({
      ...prev,
      [activeRoom.id]: [...(prev[activeRoom.id] || []), payload]
    }));
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id
          ? {
              ...r,
              lastPreview: isCharacter
                ? `${character} Animated character`
                : cleanText || (file ? 'Attachment' : ''),
              lastTime: payload.time
            }
          : r
      )
    );

    if (soundEnabled) playNotificationSound();

    // Encrypt before persisting to Firebase RTDB
    try {
      const exactRoomKey = getExactRoomKey(activeRoom.name);
      const encrypted = await encryptPayload(payload, exactRoomKey);
      const msgRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${msgId}`);
      await set(msgRef, {
        id: msgId,
        createdAt: now,
        encrypted,
        reactions: {}
      });
    } catch {
      // Offline / demo local persistence continues smoothly
    }
  };

  const handleReactMessage = async (messageId, emoji) => {
    if (!activeRoom || !identity) return;
    const roomMsgs = messagesByRoom[activeRoom.id] || [];
    const target = roomMsgs.find((m) => m.id === messageId);
    if (!target) return;

    const currentReactions = target.reactions || {};
    const currentUsers = Array.isArray(currentReactions[emoji])
      ? [...currentReactions[emoji]]
      : [];

    const hasReacted = currentUsers.includes(identity.username);
    const updatedUsers = hasReacted
      ? currentUsers.filter((u) => u !== identity.username)
      : [...currentUsers, identity.username];

    const updatedReactions = { ...currentReactions };
    if (updatedUsers.length > 0) {
      updatedReactions[emoji] = updatedUsers;
    } else {
      delete updatedReactions[emoji];
    }

    setMessagesByRoom((prev) => ({
      ...prev,
      [activeRoom.id]: (prev[activeRoom.id] || []).map((m) =>
        m.id === messageId ? { ...m, reactions: updatedReactions } : m
      )
    }));

    try {
      const exactRoomKey = getExactRoomKey(activeRoom.name);
      await set(
        ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${messageId}/reactions`),
        updatedReactions
      );
    } catch {
      // ignore offline
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!activeRoom || !messageId) return;
    setMessagesByRoom((prev) => ({
      ...prev,
      [activeRoom.id]: (prev[activeRoom.id] || []).filter((m) => m.id !== messageId)
    }));
    showToast('Message deleted');

    try {
      const exactRoomKey = getExactRoomKey(activeRoom.name);
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${messageId}`));
    } catch {
      // ignore
    }
  };

  const handleClearChat = async () => {
    if (!activeRoom) return;
    setMessagesByRoom((prev) => ({
      ...prev,
      [activeRoom.id]: []
    }));
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id ? { ...r, lastPreview: 'Chat cleared', lastTime: '' } : r
      )
    );
    showToast(`Cleared messages in #${activeRoom.name}`);

    try {
      const exactRoomKey = getExactRoomKey(activeRoom.name);
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages`));
    } catch {
      // ignore
    }
  };

  const handleDeleteChat = async () => {
    if (!activeRoom || rooms.length <= 1) return;
    const deletedRoom = activeRoom;
    const remaining = rooms.filter((r) => r.id !== deletedRoom.id);
    setRooms(remaining);
    setActiveRoomId(remaining[0].id);
    setMessagesByRoom((prev) => {
      const copy = { ...prev };
      delete copy[deletedRoom.id];
      return copy;
    });
    showToast(`Deleted room #${deletedRoom.name}`);

    try {
      const exactRoomKey = getExactRoomKey(deletedRoom.name);
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages`));
    } catch {
      // ignore
    }
  };

  const currentMessages = activeRoom ? messagesByRoom[activeRoom.id] || [] : [];
  const safeSelfKey = identity
    ? (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_')
    : '';
  const onlinePeers = roomMembers.filter(
    (m) => m.id !== safeSelfKey && m.status === 'online'
  );
  const offlinePeers = roomMembers.filter(
    (m) => m.id !== safeSelfKey && m.status !== 'online'
  );

  const activeSectionStyle = sectionColors[themeMode] || {};

  return (
    <>
      {!isWorkspaceUnlocked ? (
        <>
          <DsaNotesCover
            themeMode={themeMode}
            onToggleTheme={handleToggleTheme}
            onOpenStealthGate={() => setIsGateOpen(true)}
          />

          <StealthGateModal
            isOpen={isGateOpen}
            firebaseUser={firebaseUser}
            existingIdentity={identity}
            onCloseToNotes={() => setIsGateOpen(false)}
            onUnlocked={(unlockedIdentity) => {
              setIdentity(unlockedIdentity);
              setIsGateOpen(false);
              setIsWorkspaceUnlocked(true);
            }}
          />
        </>
      ) : (
        <div className="workspace-shell">
          <Sidebar
            currentUser={identity}
            rooms={rooms}
            activeRoomId={activeRoom?.id}
            roomPresenceMap={roomPresenceMap}
            unreadCounts={unreadCounts}
            themeMode={themeMode}
            customBgStyle={activeSectionStyle.sidebar}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onSelectRoom={(roomId) => {
              setActiveRoomId(roomId);
              setUnreadCounts((prev) => ({ ...prev, [roomId]: 0 }));
            }}
            onConnectRoom={handleConnectRoom}
            onQuickReturn={handleQuickReturnAndLock}
            onToggleTheme={handleToggleTheme}
            onOpenSettings={() => setShowSettingsDrawer(true)}
          />

          {mobileSidebarOpen && (
            <div
              className="settings-backdrop"
              style={{ zIndex: 25 }}
              onClick={() => setMobileSidebarOpen(false)}
            />
          )}

          <ChatArea
            activeRoom={activeRoom}
            messages={currentMessages}
            currentUser={identity}
            onlinePeers={onlinePeers}
            offlinePeers={offlinePeers}
            typingUsers={typingUsers}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            showMembersPanel={showMembersPanel}
            onToggleMembersPanel={() => setShowMembersPanel((prev) => !prev)}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onQuickReturn={handleQuickReturnAndLock}
            onOpenSettings={() => setShowSettingsDrawer(true)}
            onSendMessage={handleSendMessage}
            onTypingStart={handleTypingStart}
            onTypingStop={handleTypingStop}
            onReactMessage={handleReactMessage}
            onDeleteMessage={handleDeleteMessage}
            onImageClick={(url) => setPreviewImageUrl(url)}
            onToast={showToast}
            themeMode={themeMode}
            particleMode={particleMode}
            bgImageUrl={bgImageUrl}
            bgDullness={bgDullness}
            customPanelBg={activeSectionStyle.panel}
            customHeaderBg={activeSectionStyle.header}
          />

          <OnlineUsers
            members={roomMembers}
            currentUser={identity}
            typingUsers={typingUsers}
            isOpen={showMembersPanel}
            onClose={() => setShowMembersPanel(false)}
          />

          <SettingsDrawer
            isOpen={showSettingsDrawer}
            onClose={() => setShowSettingsDrawer(false)}
            themeMode={themeMode}
            onSetThemeMode={handleSetThemeMode}
            sectionColors={sectionColors}
            onSetSectionColor={handleSetSectionColor}
            onResetSectionColors={handleResetSectionColors}
            bgImageUrl={bgImageUrl}
            onSetBgImage={setBgImageUrl}
            bgDullness={bgDullness}
            onSetBgDullness={setBgDullness}
            particleMode={particleMode}
            onSetParticleMode={setParticleMode}
            activeRoomName={activeRoom?.name || ''}
            onClearChat={handleClearChat}
            onDeleteChat={handleDeleteChat}
            canDeleteRoom={rooms.length > 1}
            onToast={showToast}
          />

          {previewImageUrl && (
            <ImagePreviewModal
              imageUrl={previewImageUrl}
              onClose={() => setPreviewImageUrl(null)}
            />
          )}

          {toastMsg && <div className="workspace-toast">{toastMsg}</div>}
        </div>
      )}
    </>
  );
}
