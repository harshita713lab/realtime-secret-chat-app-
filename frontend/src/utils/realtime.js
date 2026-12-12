// Real-Time Cross-Tab & Local Fallback Engine (Messages, Typing Status, Presence & 2-Person Room Registry)

const MEMBERS_PREFIX = 'codex_room_members_';
const MESSAGES_PREFIX = 'codex_room_messages_';
const SYNC_EVENT_PREFIX = 'codex_sync_event_';

export function getLocalRoomMembers(exactRoomKey) {
  try {
    const raw = localStorage.getItem(`${MEMBERS_PREFIX}${exactRoomKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setLocalRoomMembers(exactRoomKey, members) {
  try {
    localStorage.setItem(`${MEMBERS_PREFIX}${exactRoomKey}`, JSON.stringify(members));
  } catch {
    // ignore quota errors
  }
}

export function getLocalRoomMessages(exactRoomKey) {
  try {
    const raw = localStorage.getItem(`${MESSAGES_PREFIX}${exactRoomKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setLocalRoomMessages(exactRoomKey, messages) {
  try {
    localStorage.setItem(`${MESSAGES_PREFIX}${exactRoomKey}`, JSON.stringify(messages));
  } catch {
    // ignore quota errors
  }
}

class NativeRealtimeEngine {
  constructor() {
    this.exactRoomKey = null;
    this.userId = '';
    this.channel = null;
    this.storageHandler = null;
    this.listeners = {};
  }

  initRoom(exactRoomKey, userId, handlers = {}) {
    this.leave();
    this.exactRoomKey = exactRoomKey;
    this.userId = userId;
    this.listeners = handlers;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`codex_room_bus_${exactRoomKey}`);
        this.channel.onmessage = (event) => {
          if (event?.data) {
            this._dispatch(event.data);
          }
        };
      } catch {
        this.channel = null;
      }
    }

    this.storageHandler = (e) => {
      if (e.key === `${SYNC_EVENT_PREFIX}${exactRoomKey}` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed._sender !== this.userId) {
            this._dispatch(parsed);
          }
        } catch {
          // ignore parse errors
        }
      }
    };

    window.addEventListener('storage', this.storageHandler);
  }

  _dispatch(event) {
    if (!event || !event.type) return;
    if (event.type === 'NEW_MESSAGE' && this.listeners.onMessage) {
      this.listeners.onMessage(event.payload);
    } else if (event.type === 'REACT_MESSAGE' && this.listeners.onReact) {
      this.listeners.onReact(event.payload);
    } else if (event.type === 'DELETE_MESSAGE' && this.listeners.onDelete) {
      this.listeners.onDelete(event.payload);
    } else if (event.type === 'CLEAR_CHAT' && this.listeners.onClear) {
      this.listeners.onClear();
    } else if (event.type === 'TYPING_STATE' && this.listeners.onTyping) {
      this.listeners.onTyping(event.payload);
    } else if (event.type === 'PRESENCE_UPDATE' && this.listeners.onPresence) {
      this.listeners.onPresence(event.payload);
    }
  }

  emit(type, payload = {}) {
    if (!this.exactRoomKey) return;
    const envelope = {
      type,
      payload,
      _sender: this.userId,
      _nonce: `${Date.now()}_${Math.random()}`
    };

    if (this.channel) {
      try {
        this.channel.postMessage(envelope);
      } catch {
        // ignore
      }
    }

    try {
      localStorage.setItem(
        `${SYNC_EVENT_PREFIX}${this.exactRoomKey}`,
        JSON.stringify(envelope)
      );
    } catch {
      // ignore
    }
  }

  leave() {
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
    if (this.storageHandler) {
      window.removeEventListener('storage', this.storageHandler);
      this.storageHandler = null;
    }
    this.exactRoomKey = null;
    this.listeners = {};
  }
}

export const realtimeEngine = new NativeRealtimeEngine();
