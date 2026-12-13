/**
 * ============================================================================
 * MASTER ARCHITECTURE & ANTI-REGRESSION PLAN: CODEX & COMPLEXITY (v2.0.0)
 * STEALTH DSA MONOGRAPH + PRIVATE 2-PERSON REALTIME CHAT WORKSPACE
 * ============================================================================
 * Purpose: Single source of truth for UI layout, visual identity, theme rules,
 * mobile visualViewport keyboard locking, WhatsApp-style rooms-first flow,
 * exact room matching (case + spaces), 2-person cap, presence/typing,
 * security, and strict guardrails so AI tools never break existing features.
 * ============================================================================
 */

export const CHAT_APP_MASTER_PLAN = {
  projectName: "CodexComplexityStealthChat",
  version: "2.0.0",

  /**
   * 1. ANTI-REGRESSION GUARDRAILS (AI MUST NEVER BREAK THESE)
   */
  strictGuardrails: {
    neverChangeThemeCount:
      "Only 'light' and 'dark' modes exist. Never add separate warm/cool toggles or harsh #000000 / #FFFFFF surfaces.",
    neverAddCardClutterBelowHero:
      "DSA sections below hero must stay card-free: open color-washed bands, alternating visual + summary rows, and connected SVG tree spine ending strictly at Branch 03 (Branch 04 has no center spine line).",
    neverShowInlineMessageButtonsByDefault:
      "Never render permanent Reply/Copy/Delete buttons on chat bubbles. Show '^' only on hover (desktop) or tap / press-and-hold (mobile).",
    neverLeakStealthIdentity:
      "Keep browser title, SEO meta tags, and favicon disguised as an Algorithmic DSA Monograph. Never show unread chat badges in document.title.",
    neverPreSeedDemoChats:
      "Start with a blank default workspace (zero pre-seeded rooms or fake messages). Rooms and chats are strictly isolated per user and 2-person room membership.",
    preserveExistingFeaturesOnEdit:
      "When adding or updating a feature, keep all unrelated UI elements, state keys, settings categories, and animations intact."
  },

  /**
   * 2. FRONT PAGE: STEALTH DSA MONOGRAPH (100% x 100dvh HERO + TREE NOTES)
   */
  frontPage: {
    hero: {
      viewport: "100% width x 100dvh full-screen cover (viewport-fit=cover)",
      elements: [
        "Atmospheric radial background blending lavender, aqua-blush, and gold with subtle canvas particles",
        "Readable vintage editorial heading: Cinzel Decorative drop-cap + bold italic Cormorant Garamond ('Algorithmic Compendium')",
        "Short Playfair Display italic summary line",
        "Single subtle entry button ('Open Study Margin') to launch the 2-step PIN / workspace gate"
      ]
    },
    dsaSections: {
      layoutStyle: "Open color-washed partitions (no boxed cards)",
      structure: [
        "Branch 01–03: Alternating left/right SVG visual diagram + Sinitta drop-cap note rows inside .tree-spine",
        "Branch 04: Bitmask Sets & Branch-and-Bound Pruning placed outside .tree-spine (no center vertical line cutting through text)"
      ]
    },
    quickEscape: {
      buttonLabel: "Notes (Esc)",
      keyboardShortcut: "Escape",
      onTrigger: [
        "Immediately hide chat workspace and return to DSA monograph view",
        "Update user presence to 'offline' with lastSeen and clear typing status",
        "Lock sensitive chat session state so re-entry requires 4-digit PIN verification"
      ]
    }
  },

  /**
   * 3. IDENTITY, 2-STEP PIN GATE, EXACT ROOM MATCHING & 2-PERSON CAP
   */
  identityAndRooms: {
    step1_AccountAndHandle: {
      uniqueIdSource:
        "Derived from authenticated Google account or deterministic Email UID (with background anonymous Firebase Auth session for RTDB rules)",
      usernameRule:
        "Custom @username (3-16 lowercase alphanumeric/underscore) required; verify uniqueness against Firebase RTDB & reserved handles and reject already-taken handles"
    },
    step2_PinGate: {
      pinLength: 4,
      hashing: "SHA-256 hashed per UID via Web Crypto API",
      behavior:
        "Set 4-digit PIN on first setup; verify 4-digit PIN before opening chat workspace or after Esc / idle lock"
    },
    exactSharedRooms: {
      blankDefaultState:
        "Users with no joined rooms see a clean blank workspace with an 'Enter Room Name' form; rooms are scoped per user UID so unjoined users never see others' rooms or chats",
      exactMatchRule:
        "Preserve EVERY character without trimming: lowercase, uppercase, numbers, symbols, and spaces (including single space ' ' or multiple spaces '  ') encoded via UTF-8 Base64 getExactRoomKey()",
      maxCapacity:
        "Strict maximum 2 unique members per room; a 3rd user entering the same room name is rejected with a full-room error and stays on the blank default view",
      whatsappMobileFlow:
        "On mobile (<=768px), workspace opens on the Rooms List ('mobile-rooms-view') first so users see all created/joined rooms, then tap a room to enter 'mobile-chat-view' with a Back arrow to return"
    }
  },

  /**
   * 4. THEME SYSTEM (LIGHT & DARK ONLY + AQUA BLUSH + MULTI-SECTION COLORS)
   */
  themeSystem: {
    allowedModes: ["light", "dark"],
    aquaBlushAccents:
      "Soft aqua (#2dd4bf, #5eead4, #67e8f9) and blush (#f472b6, #f9a8d4) woven into hero glows, tree spine, online dots, typing dots, and swatches",
    lightMode: {
      vibe: "Soft warm-cool balance using ultra-soft sky-blue, pastel purple, ivory, and aqua-blush mist gradients"
    },
    darkMode: {
      vibe: "Comfortable deep slate-blue tone (never stark #000000 pure black)"
    },
    multiSectionCustomization: {
      sections: ["sidebar", "header", "panel"],
      rule: "Allow independent color customization per section within both light and dark modes"
    }
  },

  /**
   * 5. REAL-TIME PRESENCE (ONLINE / OFFLINE) & TYPING INDICATOR
   */
  realtimePresenceAndTyping: {
    transport:
      "Firebase Realtime Database (secret_rooms/<exactRoomKey>) with automatic BroadcastChannel/localStorage cross-tab sync fallback",
    presenceStatus: {
      states: ["online", "offline"],
      displayInHeader:
        "Show 'Online · @username' or 'Offline · Last seen <time>' clearly in the active chat header, sidebar room status dots, and Room Presence drawer",
      updateRules: [
        "Mark user 'online' when authenticated, PIN-verified, and inside active room",
        "Mark user 'offline' with lastSeen timestamp via onDisconnect, tab close, idle timeout (10 min), or Notes (Esc) lock"
      ]
    },
    typingIndicator: {
      trigger: "900ms typing heartbeat while user types in composer",
      display:
        "Live '<@username> is typing...' indicator in ChatHeader, Sidebar room preview, and animated 3-dot pill above the composer",
      debounceMs: 1800,
      staleExpiryMs: 3500,
      clearOnSendOrEscape: true
    }
  },

  /**
   * 6. RESPONSIVE MOBILE VIEWPORT, BUBBLES, DATES, COMPOSER & '^' MENU
   */
  messagingUX: {
    mobileKeyboardLock: {
      mechanism:
        "Bind .workspace-shell to window.visualViewport height and offsetTop so mobile header/taskbar and composer stay pinned while ONLY .messages-scroll-container scrolls",
      inputZoomPrevention: "16px input font-size on mobile (<=768px) + auto-expanding textarea"
    },
    bubbles: {
      incoming: {
        label: "udr",
        style: "Purple-to-blue gradient background with crisp white text"
      },
      outgoing: {
        label: "idr",
        style: "Dark grey (#2b2f38) background with crisp white text"
      },
      smoothDelivery:
        "Animate newly sent/received messages smoothly into view and auto-scroll message list"
    },
    datesAndTime: {
      dateHeaders: "Group messages under WhatsApp-style date pills (Today, Yesterday, or formatted date)",
      messageTimestamp: "Show 24h send time cleanly on every bubble"
    },
    hoverOrHoldMenu: {
      trigger: "Mouse hover on desktop, or tap / 380ms press-and-hold on touch/mobile",
      icon: "^",
      actions: ["Reactions", "Reply", "Copy", "Delete"]
    },
    fixedComposer: {
      position: "Pinned at bottom of chat panel above safe-area / virtual keyboard; only chat history scrolls",
      controls: [
        "Animated character / sticker picker (Telegram-style spring animation)",
        "File & image attachment picker with lightbox preview",
        "Auto-growing textarea (Enter to send, Shift+Enter for newline)",
        "Send button"
      ]
    }
  },

  /**
   * 7. SETTINGS DRAWER
   */
  settingsDrawer: {
    primaryWrittenOptions: ["Jism", "Background", "Message Sound", "Clear chat", "Delete chat"],
    backgroundCategories: {
      gradients: "Preset warm, cool, and aqua-blush gradient atmospheres",
      colors: "Pure color circles only (no text on circles) for direct shade selection",
      images: "Preset scenes + dullness/dimming slider (0%-85%) for readable text",
      particles: "Animated canvas particles (stars, bubbles, petals/leaves, fireflies, off)",
      fromGallery: "Upload image from device + dullness/dimming control"
    }
  },

  /**
   * 8. SECURITY & DEPLOYMENT
   */
  securityRules: {
    encryption:
      "Encrypt message payloads with room-scoped AES-GCM (with XOR-UTF8 fallback on non-HTTPS origins) before persistence/transport",
    sanitization:
      "Sanitize message text and handles while preserving exact raw room names (including spaces and casing)",
    pinProtection: "SHA-256 hash/verify 4-digit PIN and lock session on Esc or idle timeout",
    dataDeletion:
      "Clear chat removes all room messages; Delete chat removes user membership and clears room if empty",
    deploymentTargets: ["Firebase Hosting (firebase.json -> frontend/dist)", "Netlify (netlify.toml -> base frontend)"]
  }
};

/**
 * Helper prompt builder for AI coding tools so edits stay strictly aligned.
 */
export function buildSafeFeaturePrompt(taskDescription) {
  return [
    `TASK: ${taskDescription}`,
    "FOLLOW CHAT_APP_MASTER_PLAN (v2.0.0) STRICTLY.",
    "Preserve Light/Dark-only themes, aqua-blush accents, card-free DSA tree layout (spine ending at Branch 03), exact space/case room matching, strict 2-person room limit, blank default workspace, WhatsApp-style mobile navigation, visualViewport fixed header/composer, '^' hover/hold bubble menu, 5 background categories, Online/Offline status, and live typing indicator.",
    "Keep code modular, responsive, and free of regressions."
  ].join("\n");
}
