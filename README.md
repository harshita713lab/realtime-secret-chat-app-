# Codex & Complexity — Stealth DSA Monograph & Encrypted 2-Person Realtime Chat App

A **stealth Data Structures & Algorithms (DSA) study notebook** disguised on the outside that unlocks into a **private, end-to-end encrypted, 2-person real-time chat workspace** powered by **React (Vite)** and **Firebase Realtime Database & Authentication**.

Designed for privacy, speed, and full cross-device responsiveness (320px smartphones to 4K monitors), the app blends an editorial DSA study cover with a WhatsApp-style mobile chat experience, custom Light/Dark aqua-blush themes, live online/offline presence, and real-time typing indicators.

---

## Core Architecture & Features

### 1. Stealth DSA Monograph Front Page
- **100% × 100dvh Hero Cover**: Atmospheric radial backdrop with interactive particle canvas, `Cinzel Decorative` swash drop-cap, readable `Cormorant Garamond` italic heading, `Playfair Display` summary, and a single subtle **Open Study Margin** button.
- **Card-Free Color-Washed DSA Chapters**: Open, readable topic bands covering Sliding Window Invariants, Height-Balanced Trees & Dijkstra Relaxations, Dynamic Programming DAGs, and Bitmask Pruning connected by a minimal `.tree-spine` indicator.
- **Instant Stealth Escape (`Notes (Esc)`)**: Press `Esc` or tap **Notes (Esc)** anywhere in the workspace to immediately mark yourself offline, clear typing status, lock the PIN gate, and snap back to the DSA notes page.

### 2. 2-Step Identity Gate, Exact Room Matching & 2-Person Limit
- **Unique `@username` & Auth**: Sign in with **Google** or **Email** (with deterministic UID derivation and background Firebase session), reserve a unique `@username`, and reject already-taken handles.
- **SHA-256 4-Digit PIN Lock**: Create and verify a 4-digit security PIN before entering the workspace (with automatic 10-minute idle lock).
- **Blank Default Privacy**: New or unjoined users start on a clean blank workspace with zero pre-seeded rooms or exposed chats.
- **Exact Character & Space Room Matching**: Room keys (`getExactRoomKey`) preserve **exact casing, numbers, symbols, and spaces** — even `" "` (single space) or `"  "` (double space) resolves to its own distinct room.
- **Strict 2-Person Room Capacity**: Maximum **2 unique members** per room; any 3rd user attempting to enter a full room is blocked and remains on the blank default screen.

### 3. WhatsApp-Style Mobile Flow & Fixed Keyboard Viewport
- **Rooms List First on Mobile**: Opening the workspace on mobile (`<= 768px`) displays your connected rooms list first so you can view all rooms you created or joined and tap one to chat (with a `←` back button in the chat header).
- **`visualViewport` Header & Composer Lock**: Dynamically binds workspace height to `window.visualViewport` so opening the mobile keyboard keeps the top header/taskbar and bottom composer fixed in place while **only the chat messages scroll**.
- **No Auto-Zoom on Phones**: Mobile inputs use `16px` font sizing, auto-expanding textareas, and `env(safe-area-inset-bottom)` support.

### 4. Real-Time Messaging, Presence & Typing Status
- **Live Presence (`Online` / `Offline · Last seen`)**: Synced via Firebase RTDB (`onDisconnect` updates offline + `lastSeen` timestamp) and cross-tab `BroadcastChannel`, shown in the chat header, sidebar status dots, and Room Presence panel.
- **Live Typing Status (`@username is typing...`)**: Real-time typing heartbeat with `1800ms` debounce and `3500ms` stale expiry shown in the header, sidebar preview, and animated 3-dot chat pill.
- **AES-GCM Client-Side Encryption**: Payloads are encrypted per room key before transport/storage and decrypted only for authorized members.
- **Clean Bubbles & `^` Action Menu**: Incoming (`udr`, purple-to-blue gradient) and outgoing (`idr`, dark grey) bubbles grouped under **Today / Yesterday / Date** headers. Action buttons stay hidden until hover (desktop) or tap / press-and-hold (mobile), revealing `^` with **Reactions**, **Reply**, **Copy**, and **Delete**.
- **Telegram-Style Animated Characters & Attachments**: Send spring-animated characters (`✨`), images (with lightbox preview), and downloadable files.

### 5. Theme System & Settings Drawer
- **Light & Dark Modes Only + Aqua Blush**: Soft sky-blue, pastel purple, and aqua-blush (`#2dd4bf` / `#f472b6`) tones in Light mode, and comfortable deep slate-blue in Dark mode (no harsh `#000000` or `#FFFFFF` surfaces).
- **Settings Drawer (`Jism`, `Background`, `Message Sound`, `Clear chat`, `Delete chat`)**:
  - **Jism**: Light/Dark toggle plus independent color customization for **Sidebar**, **Header**, and **Chat Panel**.
  - **Background (5 Categories)**: **Gradients**, **Colors** (pure color circles), **Images** (presets + dullness slider), **Particles** (Stars, Bubbles, Petals/Leaves, Fireflies), and **From Gallery** (device image upload + dullness slider).

---

## Project Structure

```text
ChatApp/
├── README.md
├── chatAppMasterPlan.js
├── firebase.json
├── .firebaserc
├── netlify.toml
└── frontend/
    ├── index.html
    ├── netlify.toml
    ├── package.json
    ├── vite.config.js
    ├── public/
    │   └── _redirects
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── firebase.js
        ├── index.css
        ├── utils/
        │   ├── avatar.js
        │   ├── realtime.js
        │   ├── security.js
        │   └── sound.js
        └── components/
            ├── DsaNotesCover.jsx
            ├── StealthGateModal.jsx
            ├── Sidebar.jsx
            ├── ChatHeader.jsx
            ├── ChatArea.jsx
            ├── MessageItem.jsx
            ├── MessageInput.jsx
            ├── OnlineUsers.jsx
            ├── SettingsDrawer.jsx
            └── ImagePreviewModal.jsx
```

---

## Quick Start & Local Development

### Prerequisites
- **Node.js** v18+
- **npm** or **yarn**
- A **Firebase Project** (Authentication + Realtime Database)

### 1. Configure Environment Variables
Create `frontend/.env` with your Firebase web app credentials:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 2. Install & Run Locally
```bash
cd frontend
npm install
npm run dev
```

### 3. Build for Production
```bash
cd frontend
npm run build
```

---

## Deployment

### Deploy to Firebase Hosting
```bash
cd frontend
npm run build
cd ..
firebase login
firebase deploy --only hosting
```
Make sure **Google** and **Anonymous** sign-in providers are enabled in Firebase Authentication, your Realtime Database rules permit authenticated reads/writes on `secret_rooms` and `usernames`, and your hosting domain is added under **Authorized domains**.

### Deploy to Netlify
- Root [netlify.toml](netlify.toml) sets `base = "frontend"`, `command = "npm run build"`, `publish = "dist"`, and SPA redirects (`/* -> /index.html`).
- Add the `VITE_FIREBASE_*` environment variables in **Netlify → Site configuration → Environment variables** before deploying.

---

## License
MIT License — Designed & Built by [Harshita](https://github.com/harshita713lab).
