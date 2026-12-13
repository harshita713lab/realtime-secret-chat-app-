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
  realtimeEngine,
  getLocalRoomMembers,
  setLocalRoomMembers,
  getLocalRoomMessages,
  setLocalRoomMessages
} from './utils/realtime';
import {
  auth,
  rtdb,
  isRtdbConfigured,
  onAuthStateChanged,
  signOut,
  ref,
  onValue,
  set,
  get,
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

const APPEARANCE_STORAGE_KEY = 'codex_workspace_appearance_v1';
const USER_ROOMS_PREFIX = 'codex_user_rooms_';
const MAX_ROOM_MEMBERS = 2;
const IDLE_LOCK_MS = 10 * 60 * 1000;

function loadUserRooms(uid) {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(`${USER_ROOMS_PREFIX}${uid}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserRooms(uid, roomsList) {
  if (!uid) return;
  try {
    localStorage.setItem(`${USER_ROOMS_PREFIX}${uid}`, JSON.stringify(roomsList));
  } catch {
    // ignore
  }
}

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

  const [isGateOpen, setIsGateOpen] = useState(false);
  const [isWorkspaceUnlocked, setIsWorkspaceUnlocked] = useState(false);

  // Blank default state: NO pre-seeded rooms or messages!
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [messagesByRoom, setMessagesByRoom] = useState({});
  const [roomMembers, setRoomMembers] = useState([]);
  const [typingMap, setTypingMap] = useState({}); // { [userKey]: { username, updatedAt } }
  const [typingUsers, setTypingUsers] = useState([]);
  const [roomPresenceMap, setRoomPresenceMap] = useState({});
  const [unreadCounts, setUnreadCounts] = useState({});
  const [roomJoinError, setRoomJoinError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mobileView, setMobileView] = useState('rooms'); // WhatsApp mobile flow: 'rooms' list first -> 'chat'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [rtdbError, setRtdbError] = useState('');

  const toastTimerRef = useRef(null);
  const idleTimerRef = useRef(null);
  const memberRefPath = useRef(null);
  const typingRefPath = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2500);
  }, []);

  // Sync data-theme (Light & Dark only) + persist appearance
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
      // ignore
    }
  }, [themeMode, sectionColors, particleMode, bgImageUrl, bgDullness]);

  // Load ONLY the authenticated user's own connected rooms (localStorage + Firebase RTDB sync)
  useEffect(() => {
    if (!identity?.uid) {
      setRooms([]);
      setActiveRoomId(null);
      return;
    }
    const localRooms = loadUserRooms(identity.uid);
    setRooms(localRooms);
    setActiveRoomId(localRooms.length > 0 ? localRooms[0].id : null);

    if (!isRtdbConfigured) return;
    const userRoomsRef = ref(rtdb, `user_rooms/${identity.uid}`);
    const unsubUserRooms = onValue(
      userRoomsRef,
      (snap) => {
        setRtdbError('');
        if (!snap.exists()) return;
        const val = snap.val();
        const remoteRooms = Object.values(val).filter(Boolean);
        setRooms((prev) => {
          const map = new Map();
          remoteRooms.forEach((r) => map.set(r.id, r));
          prev.forEach((r) => {
            if (!map.has(r.id)) map.set(r.id, r);
          });
          return Array.from(map.values());
        });
      },
      (err) => {
        setRtdbError(err?.code || 'RTDB permission denied');
      }
    );

    return () => unsubUserRooms();
  }, [identity?.uid]);

  // Persist user-scoped rooms whenever they change
  useEffect(() => {
    if (!identity?.uid) return;
    saveUserRooms(identity.uid, rooms);
  }, [rooms, identity?.uid]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (authUser) => {
      setFirebaseUser(authUser || null);
    });
    return () => unsub();
  }, []);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  // Quick Escape / Lock Workspace (Notes (Esc) or Escape key or Idle timeout)
  const handleQuickReturnAndLock = useCallback(async () => {
    realtimeEngine.emit('TYPING_STATE', {
      id: identity?.uid || identity?.username,
      username: identity?.username,
      isTyping: false
    });
    realtimeEngine.emit('PRESENCE_UPDATE', {
      id: identity?.uid || identity?.username,
      username: identity?.username,
      status: 'offline',
      lastSeen: Date.now()
    });
    realtimeEngine.leave();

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
    setTypingMap({});
    setTypingUsers([]);
  }, [identity]);

  // Lock workspace shell height to visualViewport so mobile keyboard never pushes header off-screen
  useEffect(() => {
    if (!isWorkspaceUnlocked) return;
    const syncViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        document.documentElement.style.setProperty('--app-viewport-height', `${vv.height}px`);
        document.documentElement.style.setProperty('--app-viewport-top', `${vv.offsetTop}px`);
        window.scrollTo(0, 0);
      }
    };
    syncViewport();
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    return () => {
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      document.documentElement.style.removeProperty('--app-viewport-height');
      document.documentElement.style.removeProperty('--app-viewport-top');
    };
  }, [isWorkspaceUnlocked]);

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

  // Prune stale typing entries every second & keep typingUsers array synced
  useEffect(() => {
    const computeActiveTypers = () => {
      const now = Date.now();
      const activeNames = Object.values(typingMap)
        .filter((entry) => entry && entry.isTyping && now - (entry.updatedAt || 0) < 3500)
        .map((entry) => entry.username);

      setTypingUsers(activeNames);
      if (activeRoom) {
        setRoomPresenceMap((prev) => ({
          ...prev,
          [activeRoom.id]: {
            ...prev[activeRoom.id],
            typingLabel:
              activeNames.length > 0
                ? `${activeNames.map((u) => `@${u}`).join(', ')} is typing...`
                : ''
          }
        }));
      }
    };

    computeActiveTypers();
    const timer = setInterval(computeActiveTypers, 1000);
    return () => clearInterval(timer);
  }, [typingMap, activeRoom?.id]);

  // Real-Time Sync for Active Room (Firebase RTDB + Cross-Tab BroadcastChannel)
  useEffect(() => {
    if (!isWorkspaceUnlocked || !activeRoom || !identity?.username) return;

    const exactRoomKey = getExactRoomKey(activeRoom.name);
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');

    // Load cached room messages immediately
    const localMsgs = getLocalRoomMessages(exactRoomKey);
    if (localMsgs.length > 0) {
      setMessagesByRoom((prev) => ({
        ...prev,
        [activeRoom.id]: prev[activeRoom.id]?.length ? prev[activeRoom.id] : localMsgs
      }));
    }

    // Ensure self is registered in local 2-person member registry as online
    const existingLocalMembers = getLocalRoomMembers(exactRoomKey);
    const updatedLocalMembers = existingLocalMembers.some((m) => m.id === safeUserKey)
      ? existingLocalMembers.map((m) =>
          m.id === safeUserKey
            ? { ...m, username: identity.username, status: 'online', lastSeen: Date.now() }
            : m
        )
      : [
          ...existingLocalMembers,
          { id: safeUserKey, uid: identity.uid, username: identity.username, status: 'online', lastSeen: Date.now() }
        ].slice(0, MAX_ROOM_MEMBERS);
    setLocalRoomMembers(exactRoomKey, updatedLocalMembers);
    setRoomMembers(updatedLocalMembers);

    // 1. Cross-Tab BroadcastChannel Engine (instant sync across browser tabs)
    realtimeEngine.initRoom(exactRoomKey, safeUserKey, {
      onMessage: async (envelope) => {
        const plain = envelope?.encrypted
          ? await decryptPayload(envelope.encrypted, exactRoomKey)
          : envelope;
        if (!plain) return;
        setMessagesByRoom((prev) => {
          const current = prev[activeRoom.id] || [];
          if (current.some((m) => m.id === plain.id)) return prev;
          const next = [...current, plain].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          setLocalRoomMessages(exactRoomKey, next);
          return { ...prev, [activeRoom.id]: next };
        });
        setRooms((prev) =>
          prev.map((r) =>
            r.id === activeRoom.id
              ? {
                  ...r,
                  lastPreview: plain.isCharacter
                    ? `${plain.character} Animated character`
                    : plain.text || (plain.file ? 'Attachment' : ''),
                  lastTime: plain.time || r.lastTime
                }
              : r
          )
        );
        if (soundEnabled) playNotificationSound();
      },
      onReact: ({ messageId, reactions }) => {
        setMessagesByRoom((prev) => {
          const next = (prev[activeRoom.id] || []).map((m) =>
            m.id === messageId ? { ...m, reactions } : m
          );
          setLocalRoomMessages(exactRoomKey, next);
          return { ...prev, [activeRoom.id]: next };
        });
      },
      onDelete: ({ messageId }) => {
        setMessagesByRoom((prev) => {
          const next = (prev[activeRoom.id] || []).filter((m) => m.id !== messageId);
          setLocalRoomMessages(exactRoomKey, next);
          return { ...prev, [activeRoom.id]: next };
        });
      },
      onClear: () => {
        setLocalRoomMessages(exactRoomKey, []);
        setMessagesByRoom((prev) => ({ ...prev, [activeRoom.id]: [] }));
      },
      onTyping: ({ id, username, isTyping, updatedAt }) => {
        if (!id || id === safeUserKey) return;
        setTypingMap((prev) => {
          const next = { ...prev };
          if (isTyping) {
            next[id] = { username, isTyping: true, updatedAt: updatedAt || Date.now() };
          } else {
            delete next[id];
          }
          return next;
        });
      },
      onPresence: (memberPayload) => {
        if (!memberPayload?.id) return;
        setRoomMembers((prev) => {
          const exists = prev.some((m) => m.id === memberPayload.id);
          const next = exists
            ? prev.map((m) => (m.id === memberPayload.id ? { ...m, ...memberPayload } : m))
            : [...prev, memberPayload].slice(0, MAX_ROOM_MEMBERS);
          setLocalRoomMembers(exactRoomKey, next);
          const peersOnline = next.some((m) => m.id !== safeUserKey && m.status === 'online');
          setRoomPresenceMap((pm) => ({
            ...pm,
            [activeRoom.id]: { ...pm[activeRoom.id], anyPeerOnline: peersOnline }
          }));
          return next;
        });
      }
    });

    realtimeEngine.emit('PRESENCE_UPDATE', {
      id: safeUserKey,
      uid: identity.uid,
      username: identity.username,
      status: 'online',
      lastSeen: Date.now()
    });

    // 2. Firebase RTDB Real-Time Sync
    const memberRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`);
    const allMembersRef = ref(rtdb, `secret_rooms/${exactRoomKey}/members`);
    const typingRef = ref(rtdb, `secret_rooms/${exactRoomKey}/typing/${safeUserKey}`);
    const allTypingRef = ref(rtdb, `secret_rooms/${exactRoomKey}/typing`);
    const messagesRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages`);

    memberRefPath.current = memberRef;
    typingRefPath.current = typingRef;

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

    const unsubMembers = onValue(allMembersRef, (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.val();
      const list = Object.keys(data).map((k) => ({
        id: k,
        uid: data[k].uid || k,
        username: data[k].username || k,
        status: data[k].status || 'online',
        lastSeen: data[k].lastSeen || Date.now()
      }));
      setRoomMembers(list);
      setLocalRoomMembers(exactRoomKey, list.slice(0, MAX_ROOM_MEMBERS));

      const peersOnline = list.some((m) => m.id !== safeUserKey && m.status === 'online');
      setRoomPresenceMap((prev) => ({
        ...prev,
        [activeRoom.id]: {
          ...prev[activeRoom.id],
          anyPeerOnline: peersOnline
        }
      }));
    });

    const unsubTyping = onValue(allTypingRef, (snapshot) => {
      if (!snapshot.exists()) {
        setTypingMap({});
        return;
      }
      const data = snapshot.val();
      const now = Date.now();
      const nextMap = {};
      Object.keys(data).forEach((k) => {
        if (k === safeUserKey) return;
        const entry = data[k];
        if (entry?.isTyping && now - (entry.updatedAt || 0) < 4000) {
          nextMap[k] = {
            username: entry.username,
            isTyping: true,
            updatedAt: entry.updatedAt || now
          };
        }
      });
      setTypingMap(nextMap);
    });

    let cancelled = false;
    const unsubMessages = onValue(messagesRef, async (snapshot) => {
      if (!snapshot.exists()) {
        if (!cancelled) {
          setLocalRoomMessages(exactRoomKey, []);
          setMessagesByRoom((prev) => ({
            ...prev,
            [activeRoom.id]: []
          }));
        }
        return;
      }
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

      setLocalRoomMessages(exactRoomKey, cleanList);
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
      realtimeEngine.emit('TYPING_STATE', {
        id: safeUserKey,
        username: identity.username,
        isTyping: false
      });
      realtimeEngine.emit('PRESENCE_UPDATE', {
        id: safeUserKey,
        username: identity.username,
        status: 'offline',
        lastSeen: Date.now()
      });
      realtimeEngine.leave();
      setTypingMap({});
      try {
        remove(typingRef);
        update(memberRef, { status: 'offline', lastSeen: Date.now() });
      } catch {
        // ignore
      }
    };
  }, [isWorkspaceUnlocked, activeRoom?.id, activeRoom?.name, identity, soundEnabled]);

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

  /**
   * Create or Join Shared Room with STRICT MAX 2 PEOPLE LIMIT & Private Isolation.
   * Returns true if joined, false if rejected.
   */
  const handleConnectRoom = async ({ roomName, personName, mode = 'create' }) => {
    const cleanName = sanitizeRoomName(roomName);
    if (cleanName.length === 0 || !identity) return false;
    setRoomJoinError('');

    const exactRoomKey = getExactRoomKey(cleanName);
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');

    let membersList = getLocalRoomMembers(exactRoomKey);
    let roomExistsInCloud = false;

    if (isRtdbConfigured) {
      try {
        const snap = await get(ref(rtdb, `secret_rooms/${exactRoomKey}/members`));
        if (snap.exists()) {
          roomExistsInCloud = true;
          const data = snap.val();
          membersList = Object.keys(data).map((k) => ({
            id: k,
            uid: data[k].uid || k,
            username: data[k].username || k,
            status: data[k].status || 'online',
            lastSeen: data[k].lastSeen || Date.now()
          }));
        }
        setRtdbError('');
      } catch (err) {
        const msg = err?.code || err?.message || 'Database read error';
        setRtdbError(msg);
        setRoomJoinError(`Firebase RTDB error (${msg}). Check Realtime Database Rules.`);
        return false;
      }
    }

    const isAlreadyMember = membersList.some(
      (m) =>
        m.id === safeUserKey ||
        m.uid === identity.uid ||
        String(m.username).toLowerCase() === String(identity.username).toLowerCase()
    );

    if (mode === 'join' && !roomExistsInCloud && membersList.length === 0) {
      const notFoundErr = `Room "${cleanName}" not found! Check exact spaces & capital/small letters, or click "+ Create Room".`;
      setRoomJoinError(notFoundErr);
      showToast(notFoundErr);
      return false;
    }

    if (!isAlreadyMember && membersList.length >= MAX_ROOM_MEMBERS) {
      const fullErr = `Room "${cleanName}" is FULL! Maximum ${MAX_ROOM_MEMBERS} people allowed per room.`;
      setRoomJoinError(fullErr);
      showToast(fullErr);
      return false;
    }

    // Register self in room members (RTDB + localStorage)
    const selfRecord = {
      id: safeUserKey,
      uid: identity.uid,
      username: identity.username,
      status: 'online',
      lastSeen: Date.now()
    };

    const nextMembers = isAlreadyMember
      ? membersList.map((m) => (m.id === safeUserKey || m.uid === identity.uid ? { ...m, ...selfRecord } : m))
      : [...membersList, selfRecord];
    setLocalRoomMembers(exactRoomKey, nextMembers);

    const otherPeer = nextMembers.find((m) => m.id !== safeUserKey);
    const derivedPerson = personName || (otherPeer ? `@${otherPeer.username}` : '');
    const trimmedForInitials = cleanName.trim();

    const newRoom = {
      id: exactRoomKey,
      name: cleanName,
      person: derivedPerson,
      initials: trimmedForInitials ? trimmedForInitials.slice(0, 2).toUpperCase() : '␣',
      lastPreview: derivedPerson ? `Private room with ${derivedPerson}` : 'Private 2-person room',
      lastTime: formatTimeShort()
    };

    if (isRtdbConfigured) {
      try {
        if (mode === 'create' && !roomExistsInCloud) {
          await set(ref(rtdb, `secret_rooms/${exactRoomKey}/meta`), {
            name: cleanName,
            createdBy: identity.uid,
            createdAt: Date.now(),
            maxMembers: MAX_ROOM_MEMBERS
          });
        }
        await set(ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`), selfRecord);
        await set(ref(rtdb, `user_rooms/${identity.uid}/${exactRoomKey}`), newRoom);
        setRtdbError('');
      } catch (err) {
        const msg = err?.code || err?.message || 'Database write error';
        setRtdbError(msg);
        setRoomJoinError(`Firebase RTDB error (${msg}). Check Realtime Database Rules.`);
        return false;
      }
    }

    const existingInUserList = rooms.find((r) => r.id === exactRoomKey || r.name === cleanName);
    if (existingInUserList) {
      if (personName) {
        setRooms((prev) =>
          prev.map((r) =>
            r.id === existingInUserList.id ? { ...r, person: personName } : r
          )
        );
      }
      setActiveRoomId(existingInUserList.id);
      setMobileView('chat');
      showToast(`Entered room #${cleanName}`);
      return true;
    }

    setRooms((prev) => [newRoom, ...prev]);
    setMessagesByRoom((prev) => ({
      ...prev,
      [newRoom.id]: getLocalRoomMessages(exactRoomKey)
    }));
    setActiveRoomId(newRoom.id);
    setMobileView('chat');
    showToast(mode === 'create' ? `Created & entered #${cleanName}` : `Joined #${cleanName}`);
    return true;
  };

  // Typing Handlers (RTDB + BroadcastChannel)
  const handleTypingStart = useCallback(() => {
    if (!activeRoom || !identity?.username) return;
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');
    const now = Date.now();

    realtimeEngine.emit('TYPING_STATE', {
      id: safeUserKey,
      username: identity.username,
      isTyping: true,
      updatedAt: now
    });

    if (typingRefPath.current) {
      set(typingRefPath.current, {
        username: identity.username,
        isTyping: true,
        updatedAt: now
      }).catch(() => {});
    }
  }, [activeRoom?.id, identity]);

  const handleTypingStop = useCallback(() => {
    if (!identity?.username) return;
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');

    realtimeEngine.emit('TYPING_STATE', {
      id: safeUserKey,
      username: identity.username,
      isTyping: false
    });

    if (typingRefPath.current) {
      remove(typingRefPath.current).catch(() => {});
    }
  }, [identity]);

  // Send Encrypted Message or Animated Character
  const handleSendMessage = async ({ text, file, replyTo, isCharacter, character }) => {
    if (!activeRoom || !identity) return;
    const cleanText = sanitizeText(text || '');
    if (!cleanText && !file && !isCharacter) return;

    const now = Date.now();
    const msgId = `msg_${now}_${Math.floor(Math.random() * 10000)}`;
    const exactRoomKey = getExactRoomKey(activeRoom.name);

    const payload = {
      id: msgId,
      createdAt: now,
      dateLabel: formatDateHeader(now),
      time: formatTimeShort(now),
      senderId: identity.uid,
      senderName: identity.username,
      text: cleanText,
      file: file || null,
      replyTo: replyTo || null,
      isCharacter: Boolean(isCharacter),
      character: character || null,
      reactions: {}
    };

    // Update active state + local room store
    setMessagesByRoom((prev) => {
      const next = [...(prev[activeRoom.id] || []), payload];
      setLocalRoomMessages(exactRoomKey, next);
      return { ...prev, [activeRoom.id]: next };
    });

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

    // Encrypt payload before transport/persistence
    const encrypted = await encryptPayload(payload, exactRoomKey);
    realtimeEngine.emit('NEW_MESSAGE', {
      id: msgId,
      createdAt: now,
      encrypted,
      reactions: {}
    });

    try {
      const msgRef = ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${msgId}`);
      await set(msgRef, {
        id: msgId,
        createdAt: now,
        encrypted,
        reactions: {}
      });
    } catch {
      // Offline / local fallback already handled
    }
  };

  const handleReactMessage = async (messageId, emoji) => {
    if (!activeRoom || !identity) return;
    const exactRoomKey = getExactRoomKey(activeRoom.name);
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

    setMessagesByRoom((prev) => {
      const next = (prev[activeRoom.id] || []).map((m) =>
        m.id === messageId ? { ...m, reactions: updatedReactions } : m
      );
      setLocalRoomMessages(exactRoomKey, next);
      return { ...prev, [activeRoom.id]: next };
    });

    realtimeEngine.emit('REACT_MESSAGE', { messageId, reactions: updatedReactions });

    try {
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
    const exactRoomKey = getExactRoomKey(activeRoom.name);

    setMessagesByRoom((prev) => {
      const next = (prev[activeRoom.id] || []).filter((m) => m.id !== messageId);
      setLocalRoomMessages(exactRoomKey, next);
      return { ...prev, [activeRoom.id]: next };
    });
    realtimeEngine.emit('DELETE_MESSAGE', { messageId });
    showToast('Message deleted');

    try {
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages/${messageId}`));
    } catch {
      // ignore
    }
  };

  const handleClearChat = async () => {
    if (!activeRoom) return;
    const exactRoomKey = getExactRoomKey(activeRoom.name);

    setLocalRoomMessages(exactRoomKey, []);
    setMessagesByRoom((prev) => ({
      ...prev,
      [activeRoom.id]: []
    }));
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id ? { ...r, lastPreview: 'Chat cleared', lastTime: '' } : r
      )
    );
    realtimeEngine.emit('CLEAR_CHAT', {});
    showToast(`Cleared messages in #${activeRoom.name}`);

    try {
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages`));
    } catch {
      // ignore
    }
  };

  const handleDeleteChat = async () => {
    if (!activeRoom || !identity) return;
    const deletedRoom = activeRoom;
    const exactRoomKey = getExactRoomKey(deletedRoom.name);
    const safeUserKey = (identity.uid || identity.username).replace(/[^a-zA-Z0-9_-]/g, '_');

    const remaining = rooms.filter((r) => r.id !== deletedRoom.id);
    setRooms(remaining);
    setActiveRoomId(remaining.length > 0 ? remaining[0].id : null);
    setMobileView('rooms');
    setMessagesByRoom((prev) => {
      const copy = { ...prev };
      delete copy[deletedRoom.id];
      return copy;
    });

    // Remove self from room members so room frees up / returns to blank default page
    const updatedLocalMembers = getLocalRoomMembers(exactRoomKey).filter(
      (m) => m.id !== safeUserKey && m.uid !== identity.uid
    );
    setLocalRoomMembers(exactRoomKey, updatedLocalMembers);
    if (updatedLocalMembers.length === 0) {
      setLocalRoomMessages(exactRoomKey, []);
    }

    showToast(`Left & removed room #${deletedRoom.name}`);

    try {
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/members/${safeUserKey}`));
      await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/typing/${safeUserKey}`));
      await remove(ref(rtdb, `user_rooms/${identity.uid}/${exactRoomKey}`));
      if (updatedLocalMembers.length === 0) {
        await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/messages`));
        await remove(ref(rtdb, `secret_rooms/${exactRoomKey}/meta`));
      }
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    await handleQuickReturnAndLock();
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    localStorage.removeItem('codex_stealth_identity');
    setIdentity(null);
    setRooms([]);
    setActiveRoomId(null);
    setMessagesByRoom({});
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
              setMobileView('rooms');
              setIsWorkspaceUnlocked(true);
            }}
          />
        </>
      ) : (
        <div className={`workspace-shell ${mobileView === 'rooms' ? 'mobile-rooms-view' : 'mobile-chat-view'}`}>
          <Sidebar
            currentUser={identity}
            rooms={rooms}
            activeRoomId={activeRoom?.id}
            roomPresenceMap={roomPresenceMap}
            unreadCounts={unreadCounts}
            roomJoinError={roomJoinError}
            onClearRoomJoinError={() => setRoomJoinError('')}
            isRtdbReady={isRtdbConfigured}
            rtdbError={rtdbError}
            themeMode={themeMode}
            customBgStyle={activeSectionStyle.sidebar}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onSelectRoom={(roomId) => {
              setActiveRoomId(roomId);
              setRoomJoinError('');
              setMobileView('chat');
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
            onBackToRooms={() => setMobileView('rooms')}
            onQuickReturn={handleQuickReturnAndLock}
            onOpenSettings={() => setShowSettingsDrawer(true)}
            onConnectRoom={handleConnectRoom}
            roomJoinError={roomJoinError}
            onClearRoomJoinError={() => setRoomJoinError('')}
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
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onSignOut={handleSignOut}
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
            canDeleteRoom={Boolean(activeRoom)}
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
