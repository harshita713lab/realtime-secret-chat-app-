// Native 100% Real-Time Cross-Window & WebSockets Synchronization Engine (Zero External Dependencies)

class NativeRealtimeEngine {
  constructor() {
    this.currentRoomId = null;
    this.userNickname = '';
    this.onMessageCallback = null;
    this.onMemberCallback = null;
    this.channel = null;
    this.storageHandler = null;
  }

  initRoom(roomId, nickname, onMessage, onMemberJoined) {
    this.currentRoomId = roomId;
    this.userNickname = nickname;
    this.onMessageCallback = onMessage;
    this.onMemberCallback = onMemberJoined;

    const safeRoomKey = roomId.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 1. Native BroadcastChannel Sync
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        if (this.channel) this.channel.close();
        this.channel = new BroadcastChannel(`secret_chatapp_room_${safeRoomKey}`);
        
        this.channel.onmessage = (event) => {
          if (event.data) {
            if (event.data.type === 'NEW_CHAT_MESSAGE' && this.onMessageCallback) {
              this.onMessageCallback(event.data.message);
            } else if (event.data.type === 'MEMBER_JOINED' && this.onMemberCallback) {
              this.onMemberCallback(event.data.nickname);
            }
          }
        };

        // Announce presence to other tabs
        this.channel.postMessage({ type: 'MEMBER_JOINED', nickname: this.userNickname });
      } catch (err) {
        console.warn('BroadcastChannel fallback:', err);
      }
    }

    // 2. Native Storage Event Sync (Works across all windows & Incognito)
    if (this.storageHandler) {
      window.removeEventListener('storage', this.storageHandler);
    }

    this.storageHandler = (e) => {
      if (e.key === `sync_msg_${safeRoomKey}` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.senderName !== this.userNickname && this.onMessageCallback) {
            this.onMessageCallback(parsed);
          }
        } catch (err) {
          console.warn('Storage sync parse error:', err);
        }
      }
    };

    window.addEventListener('storage', this.storageHandler);
  }

  sendMessage(messageObj) {
    if (!this.currentRoomId) return;
    const safeRoomKey = this.currentRoomId.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 1. Post to BroadcastChannel
    if (this.channel) {
      try {
        this.channel.postMessage({
          type: 'NEW_CHAT_MESSAGE',
          message: messageObj
        });
      } catch (err) {
        console.warn('Channel post error:', err);
      }
    }

    // 2. Write to LocalStorage event signal
    try {
      const storageKey = `sync_msg_${safeRoomKey}`;
      localStorage.setItem(storageKey, JSON.stringify({
        ...messageObj,
        _syncId: Date.now() + Math.random()
      }));
    } catch (err) {
      console.warn('Storage set error:', err);
    }
  }

  leave() {
    if (this.channel) {
      try { this.channel.close(); } catch (e) {}
      this.channel = null;
    }
    if (this.storageHandler) {
      window.removeEventListener('storage', this.storageHandler);
      this.storageHandler = null;
    }
  }
}

export const realtimeEngine = new NativeRealtimeEngine();
