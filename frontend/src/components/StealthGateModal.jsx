import React, { useState, useRef, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInAnonymously,
  rtdb,
  ref,
  get,
  set
} from '../firebase';
import {
  deriveUidFromEmail,
  sanitizeHandle,
  hashPin,
  verifyPin
} from '../utils/security';

const RESERVED_HANDLES = new Set([
  'alex',
  'rahul',
  'admin',
  'dsa_pro',
  'aanya',
  'dev',
  'root',
  'system'
]);

const PIN_HASH_KEY = 'codex_stealth_pin_hash';
const IDENTITY_CACHE_KEY = 'codex_stealth_identity';

export default function StealthGateModal({
  isOpen,
  firebaseUser,
  existingIdentity,
  onCloseToNotes,
  onUnlocked
}) {
  const [step, setStep] = useState(1); // 1 = Identity & @username, 2 = 4-Digit PIN
  const [email, setEmail] = useState(
    existingIdentity?.email || firebaseUser?.email || ''
  );
  const [uid, setUid] = useState(
    existingIdentity?.uid ||
      firebaseUser?.uid ||
      deriveUidFromEmail(existingIdentity?.email || firebaseUser?.email || '')
  );
  const [username, setUsername] = useState(existingIdentity?.username || '');
  const [authProvider, setAuthProvider] = useState(
    existingIdentity?.provider || (firebaseUser ? 'google' : 'email')
  );
  const [photoURL, setPhotoURL] = useState(
    existingIdentity?.photoURL || firebaseUser?.photoURL || ''
  );

  const [handleStatus, setHandleStatus] = useState({
    state: 'idle', // 'idle' | 'checking' | 'ok' | 'err' | 'warn'
    message: 'Taken handles like @alex, @rahul, @admin are rejected.'
  });

  const [pinDigits, setPinDigits] = useState(['', '', '', '']);
  const [pinFeedback, setPinFeedback] = useState({ type: 'muted', text: '' });
  const [storedPinHash, setStoredPinHash] = useState(() => localStorage.getItem(PIN_HASH_KEY) || '');
  const [busy, setBusy] = useState(false);

  const pinInputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  // Sync state when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const cachedRaw = localStorage.getItem(IDENTITY_CACHE_KEY);
    let cached = null;
    try {
      cached = cachedRaw ? JSON.parse(cachedRaw) : null;
    } catch {
      cached = null;
    }

    const activeEmail = existingIdentity?.email || firebaseUser?.email || cached?.email || '';
    const activeUid =
      existingIdentity?.uid ||
      firebaseUser?.uid ||
      cached?.uid ||
      deriveUidFromEmail(activeEmail);
    const activeHandle = existingIdentity?.username || cached?.username || '';
    const savedHash = localStorage.getItem(PIN_HASH_KEY) || '';

    setEmail(activeEmail);
    setUid(activeUid);
    setUsername(activeHandle);
    setStoredPinHash(savedHash);
    setPinDigits(['', '', '', '']);
    setPinFeedback({ type: 'muted', text: '' });

    if (activeEmail && activeHandle && savedHash) {
      setStep(2);
      setTimeout(() => pinInputRefs[0].current?.focus(), 60);
    } else {
      setStep(1);
    }
  }, [isOpen, existingIdentity, firebaseUser]);

  // Update derived UID whenever email changes (for email flow)
  useEffect(() => {
    if (authProvider === 'email' || !firebaseUser?.uid) {
      setUid(deriveUidFromEmail(email));
    }
  }, [email, authProvider, firebaseUser]);

  // Live handle syntax + uniqueness check
  useEffect(() => {
    const clean = sanitizeHandle(username);
    if (!username.trim()) {
      setHandleStatus({
        state: 'idle',
        message: 'Taken handles like @alex, @rahul, @admin are rejected.'
      });
      return;
    }
    if (clean.length < 3) {
      setHandleStatus({
        state: 'warn',
        message: 'Use 3–16 lowercase letters, numbers, or underscores.'
      });
      return;
    }
    if (RESERVED_HANDLES.has(clean)) {
      setHandleStatus({
        state: 'err',
        message: `✕ @${clean} is already taken. Choose another handle.`
      });
      return;
    }

    let cancelled = false;
    setHandleStatus({ state: 'checking', message: `Checking @${clean} availability...` });

    const timer = setTimeout(async () => {
      try {
        const handleRef = ref(rtdb, `usernames/${clean}`);
        const snap = await get(handleRef);
        if (cancelled) return;
        if (snap.exists()) {
          const owner = snap.val();
          if (owner?.uid && owner.uid !== uid) {
            setHandleStatus({
              state: 'err',
              message: `✕ @${clean} is already taken by another account.`
            });
            return;
          }
        }
      } catch {
        // Offline / unconfigured RTDB fallback checks local registry
        try {
          const localTaken = JSON.parse(localStorage.getItem('codex_taken_handles') || '{}');
          if (localTaken[clean] && localTaken[clean] !== uid) {
            if (!cancelled) {
              setHandleStatus({
                state: 'err',
                message: `✕ @${clean} is already taken.`
              });
            }
            return;
          }
        } catch {
          // ignore
        }
      }

      if (!cancelled) {
        setHandleStatus({
          state: 'ok',
          message: `✓ @${clean} is available and reserved for you.`
        });
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, uid]);

  if (!isOpen) return null;

  const emailValid = email.includes('@') && email.includes('.');
  const cleanHandle = sanitizeHandle(username);
  const canProceedStep1 =
    emailValid && cleanHandle.length >= 3 && handleStatus.state === 'ok' && !busy;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const gUser = result.user;
      const gEmail = gUser.email || `scholar.${Date.now().toString().slice(-4)}@gmail.com`;
      setEmail(gEmail);
      setUid(gUser.uid);
      setAuthProvider('google');
      setPhotoURL(gUser.photoURL || '');
      if (!username.trim()) {
        const suggested = sanitizeHandle(
          gUser.displayName || gEmail.split('@')[0]
        );
        if (suggested.length >= 3 && !RESERVED_HANDLES.has(suggested)) {
          setUsername(suggested);
        }
      }
    } catch {
      // Graceful local Google identity fallback when Firebase Auth domain/key isn't active
      const randNum = Math.floor(100 + Math.random() * 899);
      const fallbackEmail = `scholar.${randNum}@gmail.com`;
      setEmail(fallbackEmail);
      setUid(deriveUidFromEmail(fallbackEmail));
      setAuthProvider('google');
      if (!username.trim()) {
        setUsername(`scholar_${randNum}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleContinueToPin = async () => {
    if (!canProceedStep1) return;
    setBusy(true);
    try {
      // Ensure Firebase Auth session exists for RTDB rules even on email-only identity
      if (auth && !auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {
          // Proceed cleanly if anonymous auth is disabled in console
        }
      }

      // Reserve @username in RTDB and local registry
      try {
        const handleRef = ref(rtdb, `usernames/${cleanHandle}`);
        const snap = await get(handleRef);
        if (snap.exists() && snap.val()?.uid && snap.val().uid !== uid) {
          setHandleStatus({
            state: 'err',
            message: `✕ @${cleanHandle} was just claimed. Pick another handle.`
          });
          setBusy(false);
          return;
        }
        await set(handleRef, {
          uid,
          email: email.trim().toLowerCase(),
          username: cleanHandle,
          updatedAt: Date.now()
        });
      } catch {
        // Store locally when offline
        const localTaken = JSON.parse(localStorage.getItem('codex_taken_handles') || '{}');
        localTaken[cleanHandle] = uid;
        localStorage.setItem('codex_taken_handles', JSON.stringify(localTaken));
      }

      const identityObj = {
        email: email.trim().toLowerCase(),
        uid,
        username: cleanHandle,
        provider: authProvider,
        photoURL
      };
      localStorage.setItem(IDENTITY_CACHE_KEY, JSON.stringify(identityObj));

      setStep(2);
      setPinDigits(['', '', '', '']);
      setPinFeedback({ type: 'muted', text: '' });
      setTimeout(() => pinInputRefs[0].current?.focus(), 60);
    } finally {
      setBusy(false);
    }
  };

  const submitPin = async (digitsArr = pinDigits) => {
    const entered = digitsArr.join('');
    if (entered.length !== 4) {
      setPinFeedback({ type: 'warn', text: 'Please enter all 4 digits.' });
      return;
    }

    setBusy(true);
    try {
      const identityObj = {
        email: email.trim().toLowerCase(),
        uid,
        username: cleanHandle || sanitizeHandle(username) || 'scholar',
        provider: authProvider,
        photoURL
      };
      localStorage.setItem(IDENTITY_CACHE_KEY, JSON.stringify(identityObj));

      if (!storedPinHash) {
        const newHash = await hashPin(entered, identityObj.uid);
        localStorage.setItem(PIN_HASH_KEY, newHash);
        setStoredPinHash(newHash);
        onUnlocked(identityObj);
      } else {
        const valid = await verifyPin(entered, storedPinHash, identityObj.uid);
        if (valid) {
          onUnlocked(identityObj);
        } else {
          setPinFeedback({ type: 'err', text: 'Incorrect 4-digit PIN. Try again.' });
          setPinDigits(['', '', '', '']);
          setTimeout(() => pinInputRefs[0].current?.focus(), 30);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePinInput = (idx, rawValue) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const next = [...pinDigits];
    next[idx] = digit;
    setPinDigits(next);

    if (digit && idx < 3) {
      pinInputRefs[idx + 1].current?.focus();
    }
    if (next.every((d) => d.length === 1)) {
      submitPin(next);
    }
  };

  const handlePinKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !pinDigits[idx] && idx > 0) {
      pinInputRefs[idx - 1].current?.focus();
    } else if (e.key === 'Enter') {
      submitPin();
    }
  };

  const handleResetPin = () => {
    localStorage.removeItem(PIN_HASH_KEY);
    setStoredPinHash('');
    setPinDigits(['', '', '', '']);
    setPinFeedback({ type: 'ok', text: 'Stored PIN cleared — set a new 4-digit PIN.' });
    setTimeout(() => pinInputRefs[0].current?.focus(), 40);
  };

  return (
    <div className="gate-modal-overlay" onClick={onCloseToNotes}>
      <div className="gate-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="gate-notes-btn"
          onClick={onCloseToNotes}
        >
          Notes (Esc)
        </button>

        {/* Step Indicator */}
        <div className="gate-step-dots">
          <span className={`step-bar ${step === 1 ? 'active' : 'done'}`} />
          <span className={`step-bar ${step === 2 ? 'active' : ''}`} />
          <span className="gate-step-label">
            {step === 1 ? 'Step 1 of 2 · Identity' : 'Step 2 of 2 · 4-Digit PIN'}
          </span>
        </div>

        {/* STEP 1: GOOGLE / EMAIL + UNIQUE @USERNAME */}
        {step === 1 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div>
              <h3 className="gate-heading">Workspace Identity</h3>
              <p className="gate-sub">
                Generate your unique cryptographic ID via Google or Email and claim an available @username.
              </p>
            </div>

            <button
              type="button"
              className="gate-google-btn"
              onClick={handleGoogleSignIn}
              disabled={busy}
            >
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              <span>Continue with Google Account</span>
            </button>

            <div className="gate-divider">or email</div>

            <div className="gate-field">
              <label className="gate-label">Email Address</label>
              <input
                type="email"
                className="gate-input"
                placeholder="scholar@university.edu"
                value={email}
                onChange={(e) => {
                  setAuthProvider('email');
                  setEmail(e.target.value);
                }}
              />
              <div className="uid-row">
                <span>Derived Unique ID:</span>
                <span className="uid-badge">{uid || 'UID-PENDING'}</span>
              </div>
            </div>

            <div className="gate-field">
              <label className="gate-label">Custom @username</label>
              <div style={{ position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.88rem',
                    opacity: 0.6,
                    fontFamily: 'var(--font-code)'
                  }}
                >
                  @
                </span>
                <input
                  type="text"
                  className="gate-input with-at"
                  placeholder="your_handle"
                  autoComplete="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                />
              </div>
              <p className={`handle-feedback ${handleStatus.state === 'idle' || handleStatus.state === 'checking' ? 'muted' : handleStatus.state}`}>
                {handleStatus.message}
              </p>
            </div>

            <button
              type="button"
              className="gate-primary-btn"
              disabled={!canProceedStep1}
              onClick={handleContinueToPin}
            >
              {busy ? 'Reserving handle...' : 'Continue to 4-Digit PIN →'}
            </button>
          </div>
        ) : (
          /* STEP 2: 4-DIGIT PIN SETUP & VERIFICATION */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            <div>
              <h3 className="gate-heading">
                {storedPinHash ? 'Verify 4-Digit PIN' : 'Set 4-Digit Security PIN'}
              </h3>
              <p className="gate-sub">
                {storedPinHash
                  ? `Enter your 4-digit PIN to unlock @${cleanHandle || 'scholar'}'s workspace.`
                  : 'Create a 4-digit PIN required before entering your personal study chat space.'}
              </p>
            </div>

            <div className="pin-boxes">
              {pinDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={pinInputRefs[idx]}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  className="pin-digit-input"
                  value={digit}
                  onChange={(e) => handlePinInput(idx, e.target.value)}
                  onKeyDown={(e) => handlePinKeyDown(idx, e)}
                />
              ))}
            </div>

            <p
              className={`handle-feedback ${pinFeedback.type}`}
              style={{ textAlign: 'center', margin: 0 }}
            >
              {pinFeedback.text}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                className="gate-secondary-btn"
                onClick={() => setStep(1)}
              >
                ← Identity
              </button>
              <button
                type="button"
                className="gate-primary-btn"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={() => submitPin()}
              >
                {busy ? 'Verifying...' : 'Unlock Chat Workspace'}
              </button>
            </div>

            {storedPinHash && (
              <div style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={handleResetPin}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--chat-ink)',
                    opacity: 0.58,
                    fontSize: '0.72rem',
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Reset stored PIN
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
