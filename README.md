# 🤫 Realtime Secret Chat App

A modern, responsive, high-performance real-time messaging web application built with **React (Vite)** and **Firebase (Realtime Database & Authentication)**. Features WhatsApp-style mobile navigation, dynamic multi-screen responsiveness, image attachments with zero-cutoff scaling, emoji reactions, interactive single-emoji keyframe animations, and custom theme customization.

---

## 🌟 Features & Highlights

- ⚡ **Instant Real-time Messaging**: Powered by Firebase Realtime Database for zero-latency messaging across public channels and private 1-on-1 direct messages.
- 🎨 **Unified & Glassmorphic UI**: Single centralized stylesheet (`src/index.css`) supporting Dark/Light themes, custom background dimming, and smooth transition animations.
- 📱 **WhatsApp-Style Mobile Layout**: Specialized dual-view state machine for small screen devices (<768px) with quick 3-dots action drawer and smooth room/chat switching.
- 🖼️ **Responsive Image & File Attachments**: Automatic aspect-ratio container scaling preventing image cutoff across all screen resolutions (320px to 4K displays).
- 💬 **Formatted Text & Emoji Engine**: Correct word wrapping (`pre-wrap` / `break-word`) preserving single spaces, paired with animated pure-emoji reactions (`pulseHeart`, `fireFlicker`, `laughBounce`, etc.).
- 👥 **Presence & Typing Status**: Real-time user online tracking with status dots and dynamic typing indicators.
- 🔒 **Firebase Authentication & Security**: Custom room/DM authorization with persistent session management.

---

## 📂 Project Architecture

```
ChatApp/
├── README.md
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── netlify.toml
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── firebase.js               # Firebase Config & Realtime DB setup
        ├── index.css                 # Central Unified Stylesheet
        ├── utils/
        │   ├── avatar.js             # User Avatar Generators & Fallbacks
        │   ├── realtime.js           # Realtime DB Helpers
        │   └── sound.js              # Web Audio Chimes
        └── components/
            ├── AuthModal.jsx
            ├── LoginModal.jsx
            ├── Sidebar.jsx
            ├── ChatHeader.jsx
            ├── ChatArea.jsx
            ├── MessageItem.jsx       # Message Bubble & Image Attachment Rendering
            ├── MessageInput.jsx      # Input Box, File Upload & Emoji Picker
            ├── OnlineUsers.jsx       # Realtime Active Users Drawer
            ├── CreateRoomModal.jsx
            ├── ImagePreviewModal.jsx
            ├── RoomSelectModal.jsx
            ├── SettingsModal.jsx
            └── DsaNotesCover.jsx
```

---

## 🛠️ Quick Start Guide

### Prerequisites
- Node.js (v16+ recommended)
- npm or yarn

### Installation & Execution

1. **Clone the repository:**
   ```bash
   git clone https://github.com/harshita713lab/realtime-secret-chat-app-.git
   cd realtime-secret-chat-app-/frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   > App will be running at `http://localhost:5173` (or Vite assigned port).

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## 🚀 Deployment

The project includes `frontend/netlify.toml` configured for one-click single page app (SPA) deployment on Netlify or Vercel.

---

## 📄 License

MIT License. Designed & Developed by [Harshita](https://github.com/harshita713lab).
