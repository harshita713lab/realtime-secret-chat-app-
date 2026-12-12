/**
 * ============================================================================
 * MASTER ARCHITECTURE & ANTI-REGRESSION PLAN: STEALTH DSA NOTEBOOK + CHAT APP
 * ============================================================================
 * Purpose: Single source of truth for UI layout, theme rules, presence/typing,
 * messaging mechanics, security, and strict guardrails so AI tools do not
 * break or overwrite existing features.
 * ============================================================================
 */

export const CHAT_APP_MASTER_PLAN = {
  projectName: "StealthDSANotebookChat",
  version: "1.0.0",

  /**
   * 1. ANTI-REGRESSION GUARDRAILS (AI MUST NEVER BREAK THESE)
   */
  strictGuardrails: {
    neverChangeThemeCount: "Only 'light' and 'dark' modes exist. Never add separate warm/cool toggles or harsh #000000 / #FFFFFF surfaces.",
    neverAddCardClutterBelowHero: "DSA sections below hero must stay card-free: open color-washed bands, alternating visual + summary rows, and connected SVG tree chain.",
    neverShowInlineMessageButtonsByDefault: "Never render permanent Reply/Copy/Delete buttons on chat bubbles. Show '^' only on hover (desktop) or long-press/hold (mobile).",
    neverLeakStealthIdentity: "Keep browser title and favicon disguised as DSA notes. Never show unread chat badges in document.title.",
    preserveExistingFeaturesOnEdit: "When adding or updating a feature, keep all unrelated UI elements, state keys, settings categories, and animations intact."
  },

  /**
   * 2. FRONT PAGE: STEALTH DSA NOTEBOOK (100vw x 100vh HERO + TREE NOTES)
   */
  frontPage: {
    hero: {
      viewport: "100vw x 100vh full-screen cover",
      elements: [
        "Atmospheric background visual blending with active light/dark palette",
        "Large animated heading with Sinitta-style swash drop-cap and Bladge-style vintage calligraphic script",
        "Short editorial summary line",
        "Single subtle entry button to open 2-step PIN / chat workspace"
      ]
    },
    dsaSections: {
      layoutStyle: "Open color-washed partitions (no boxed cards)",
      structure: [
        "Alternating left/right visual diagram + concise note rows",
        "Connected vertical/branching SVG tree chain linking topics"
      ]
    },
    quickEscape: {
      buttonLabel: "Notes (Esc)",
      keyboardShortcut: "Escape",
      onTrigger: [
        "Immediately hide chat workspace and return to DSA notes view",
        "Lock sensitive chat session state so re-entry requires PIN verification"
      ]
    }
  },

  /**
   * 3. IDENTITY, 2-STEP PIN GATE & SHARED ROOMS
   */
  identityAndRooms: {
    step1_AccountAndHandle: {
      uniqueIdSource: "Derived from authenticated Google account or Email",
      usernameRule: "Custom @username required; check uniqueness before saving and reject already-taken handles"
    },
    step2_PinGate: {
      pinLength: 4,
      behavior: "Set 4-digit PIN on first setup; verify 4-digit PIN before opening chat workspace or after lock/escape"
    },
    sharedRooms: {
      sidebarList: "Show connected rooms/chats with status dot, last preview, and timestamp",
      joinRule: "Match users by exact roomName and optional memberName (@username or display label)"
    }
  },

  /**
   * 4. THEME SYSTEM (LIGHT & DARK ONLY + MULTI-SECTION COLORS)
   */
  themeSystem: {
    allowedModes: ["light", "dark"],
    lightMode: {
      vibe: "Soft warm-cool balance using very light sky-blue and pastel purple gradients with subtle particles"
    },
    darkMode: {
      vibe: "Comfortable dark-blue tone (never stark pure black)"
    },
    multiSectionCustomization: {
      sections: ["sidebar", "header", "chatPanel"],
      rule: "Allow independent color customization per section within both light and dark modes"
    }
  },

  /**
   * 5. REAL-TIME PRESENCE (ONLINE / OFFLINE) & TYPING INDICATOR
   */
  realtimePresenceAndTyping: {
    presenceStatus: {
      states: ["online", "offline"],
      displayInHeader: "Show both current status ('Online' or 'Offline' + last seen) clearly in the active chat header",
      updateRules: [
        "Mark user 'online' when authenticated, PIN-verified, and inside active workspace",
        "Mark user 'offline' (with timestamp) on tab close, disconnect, inactivity timeout, or Notes (Esc) lock"
      ]
    },
    typingIndicator: {
      trigger: "When the other user types in the room composer",
      display: "Show clear live indicator (e.g., '<username> is typing...') in header/chat status area",
      debounceMs: 1800,
      clearOnSendOrEscape: true
    }
  },

  /**
   * 6. CHAT BUBBLES, DATES, TIMESTAMPS, FIXED COMPOSER & '^' MENU
   */
  messagingUX: {
    bubbles: {
      incoming: {
        label: "udr",
        style: "Purple-to-blue gradient background with white text"
      },
      outgoing: {
        label: "idr",
        style: "Dark grey background with white text"
      },
      smoothDelivery: "Animate newly sent/received messages smoothly into view and auto-scroll message list while keeping composer fixed at bottom"
    },
    datesAndTime: {
      dateHeaders: "Group messages under date headers (e.g., Today, Yesterday, or formatted date)",
      messageTimestamp: "Show send time on messages cleanly without clutter"
    },
    hoverOrHoldMenu: {
      trigger: "Mouse hover on desktop or press-and-hold on touch/mobile",
      icon: "^",
      actions: ["Reply", "Reactions", "Copy", "Delete"]
    },
    fixedComposer: {
      position: "Pinned/fixed at bottom of chat workspace; only chat history scrolls",
      controls: [
        "Animated character / sticker picker (Telegram-style smooth animation on send)",
        "Text input field (Enter to send, Shift+Enter for newline)",
        "Send button"
      ]
    }
  },

  /**
   * 7. SETTINGS DRAWER
   */
  settingsDrawer: {
    primaryWrittenOptions: ["Jism", "Clear chat", "Delete chat", "Background"],
    backgroundCategories: {
      gradients: "Preset gradient options",
      colors: "Color circles only for direct shade selection",
      images: "Preset images + dullness/dimming control for readable text",
      particles: "Animated particles (stars, bubbles, petals/leaves, fireflies)",
      fromGallery: "Upload image from device + dullness/dimming control"
    }
  },

  /**
   * 8. SECURITY CHECKLIST
   */
  securityRules: {
    encryption: "Encrypt message payloads before persistence/transport and decrypt only for authorized room members",
    sanitization: "Escape/sanitize all user text, usernames, and room names to prevent XSS or script injection",
    pinProtection: "Hash/verify 4-digit PIN cleanly and lock session on Esc or idle timeout",
    dataDeletion: "Ensure 'Clear chat' and 'Delete chat' remove messages from active state and backing store"
  }
};

/**
 * Helper prompt builder for AI coding tools so edits stay strictly aligned.
 */
export function buildSafeFeaturePrompt(taskDescription) {
  return [
    `TASK: ${taskDescription}`,
    "FOLLOW CHAT_APP_MASTER_PLAN STRICTLY.",
    "Do NOT remove or alter Light/Dark-only themes, card-free DSA tree layout, '^' hover/hold bubble menu, fixed bottom composer, 5 background categories, Online/Offline status, or live typing indicator.",
    "Keep code modular, clean, and free of regressions."
  ].join("\n");
}