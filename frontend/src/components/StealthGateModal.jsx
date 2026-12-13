import React, { useState, useRef, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  isFirebaseConfigured,
  isRtdbConfigured,
  rtdb,
  ref,
  get,
  set
} from '../firebase';
import {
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

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized in Firebase. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return 'Invalid email or password. If you are new, switch to the Sign Up tab.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'This email is already registered. Switch to the Log In tab.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by the browser. Please allow popups for this site and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method is disabled. Enable it in Firebase Console → Authentication → Sign-in method.';
  }
  return (err?.message || 'Authentication failed.').replace('Firebase: ', '');
}

export default function StealthGateModal({
  isOpen,
  firebaseUser,
  existingIdentity,
  onCloseToNotes,
  onUnlocked
}) {
  const [step, setStep] = useState(1); // 1 = Firebase Auth & @username, 2 = 4-Digit PIN
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup' | 'google'

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [authError, setAuthError] = useState('');

  const [handleStatus, setHandleStatus] = useState({
    state: 'idle',
    message: 'Choose a unique @username (letters, numbers, underscore).'
  });

  const [pinDigits, setPinDigits] = useState(['', '', '', '']);
  const [pinFeedback, setPinFeedback] = useState({ type: 'muted', text: '' });
  const [storedPinHash, setStoredPinHash] = useState(() => localStorage.getItem(PIN_HASH_KEY) || '');
  const [busy, setBusy] = useState(false);

  const pinInputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  // Sync state when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setAuthError('');
    setPinDigits(['', '', '', '']);
    setPinFeedback({ type: 'muted', text: '' });
    const savedHash = localStorage.getItem(PIN_HASH_KEY) || '';
    setStoredPinHash(savedHash);

    if (firebaseUser) {
      setEmail(firebaseUser.email || '');
      // Check if this authenticated user already has a saved @username in RTDB or cache
      const cachedHandle =
        existingIdentity?.uid === firebaseUser.uid ? existingIdentity.username : '';

      if (cachedHandle && savedHash) {
        setUsername(cachedHandle);
        setStep(2);
        setTimeout(() => pinInputRefs[0].current?.focus(), 60);
      } else {
        setStep(1);
        // Fetch username from RTDB if returning on a new device
        if (isRtdbConfigured) {
          get(ref(rtdb, `users/${firebaseUser.uid}/username`))
            .then((snap) => {
              if (snap.exists() && snap.val()) {
                setUsername(snap.val());
              }
            })
            .catch(() => {});
        }
      }
    } else {
      setStep(1);
    }
  }, [isOpen, firebaseUser, existingIdentity]);

  // Live @username uniqueness check against Firebase RTDB
  useEffect(() => {
    const clean = sanitizeHandle(username);
    if (!username.trim()) {
      setHandleStatus({
        state: 'idle',
        message: 'Choose a unique @username (3–16 lowercase letters, numbers, _).'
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
        message: `✕ @${clean} is reserved. Choose another handle.`
      });
      return;
    }

    let cancelled = false;
    setHandleStatus({ state: 'checking', message: `Checking @${clean} availability...` });

    const timer = setTimeout(async () => {
      try {
        const snap = await get(ref(rtdb, `usernames/${clean}`));
        if (cancelled) return;
        if (snap.exists()) {
          const owner = snap.val();
          const currentUid = firebaseUser?.uid;
          if (owner?.uid && owner.uid !== currentUid) {
            setHandleStatus({
              state: 'err',
              message: `✕ @${clean} is already taken by another user.`
            });
            return;
          }
        }
        setHandleStatus({
          state: 'ok',
          message: `✓ @${clean} is available.`
        });
      } catch (err) {
        if (!cancelled) {
          setHandleStatus({
            state: 'ok',
            message: `✓ @${clean} ready (RTDB check pending: ${err?.code || 'offline'}).`
          });
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, firebaseUser?.uid]);

  if (!isOpen) return null;

  const cleanHandle = sanitizeHandle(username);

  const reserveHandleAndProceedToPin = async (authedUser) => {
    const targetHandle = cleanHandle || sanitizeHandle(authedUser.displayName || authedUser.email?.split('@')[0] || '');
    if (targetHandle.length < 3 || RESERVED_HANDLES.has(targetHandle)) {
      setAuthError('Please enter an available @username (at least 3 characters) before continuing.');
      return;
    }

    if (isRtdbConfigured) {
      const handleRef = ref(rtdb, `usernames/${targetHandle}`);
      const snap = await get(handleRef);
      if (snap.exists() && snap.val()?.uid && snap.val().uid !== authedUser.uid) {
        setHandleStatus({
          state: 'err',
          message: `✕ @${targetHandle} is already taken. Choose another handle.`
        });
        return;
      }

      await set(handleRef, {
        uid: authedUser.uid,
        email: (authedUser.email || '').toLowerCase(),
        username: targetHandle,
        updatedAt: Date.now()
      });

      await set(ref(rtdb, `users/${authedUser.uid}/profile`), {
        uid: authedUser.uid,
        email: (authedUser.email || '').toLowerCase(),
        username: targetHandle,
        updatedAt: Date.now()
      });

      await set(ref(rtdb, `users/${authedUser.uid}/username`), targetHandle);
    }

    const identityObj = {
      email: (authedUser.email || '').toLowerCase(),
      uid: authedUser.uid,
      username: targetHandle,
      provider: authedUser.providerData?.[0]?.providerId || 'firebase',
      photoURL: authedUser.photoURL || ''
    };
    localStorage.setItem(IDENTITY_CACHE_KEY, JSON.stringify(identityObj));
    setUsername(targetHandle);
    setStep(2);
    setPinDigits(['', '', '', '']);
    setPinFeedback({ type: 'muted', text: '' });
    setTimeout(() => pinInputRefs[0].current?.focus(), 60);
  };

  // Real Google Sign-In
  const handleGoogleSignIn = async () => {
    setAuthError('');
    if (!isFirebaseConfigured) {
      setAuthError(
        'Firebase Auth is not configured on this deployment. Add VITE_FIREBASE_* environment variables in Netlify and redeploy.'
      );
      return;
    }

    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const gUser = result.user;
      setEmail(gUser.email || '');

      // Check if user already has a saved @username in RTDB
      let resolvedHandle = cleanHandle;
      if (!resolvedHandle && isRtdbConfigured) {
        try {
          const snap = await get(ref(rtdb, `users/${gUser.uid}/username`));
          if (snap.exists() && snap.val()) {
            resolvedHandle = sanitizeHandle(snap.val());
            setUsername(resolvedHandle);
          }
        } catch {
          // ignore
        }
      }

      if (resolvedHandle.length >= 3 && !RESERVED_HANDLES.has(resolvedHandle)) {
        await reserveHandleAndProceedToPin(gUser);
      } else {
        setAuthError('Google account signed in! Now choose your unique @username below and click Continue.');
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Real Email + Password Log In / Sign Up
  const handleEmailAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!isFirebaseConfigured) {
      setAuthError(
        'Firebase Auth is not configured on this deployment. Add VITE_FIREBASE_* environment variables in Netlify and redeploy.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setAuthError('Please enter both email and password.');
      return;
    }

    if (authTab === 'signup') {
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
      if (cleanHandle.length < 3 || handleStatus.state === 'err') {
        setAuthError('Please enter an available @username before signing up.');
        return;
      }
    }

    setBusy(true);
    try {
      const cred =
        authTab === 'signup'
          ? await createUserWithEmailAndPassword(auth, email.trim(), password)
          : await signInWithEmailAndPassword(auth, email.trim(), password);

      const authedUser = cred.user;

      if (authTab === 'login' && cleanHandle.length < 3 && isRtdbConfigured) {
        try {
          const snap = await get(ref(rtdb, `users/${authedUser.uid}/username`));
          if (snap.exists() && snap.val()) {
            const savedHandle = sanitizeHandle(snap.val());
            setUsername(savedHandle);
            const identityObj = {
              email: (authedUser.email || '').toLowerCase(),
              uid: authedUser.uid,
              username: savedHandle,
              provider: 'password',
              photoURL: authedUser.photoURL || ''
            };
            localStorage.setItem(IDENTITY_CACHE_KEY, JSON.stringify(identityObj));
            setStep(2);
            setBusy(false);
            return;
          }
        } catch {
          // ignore
        }
      }

      await reserveHandleAndProceedToPin(authedUser);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Already signed into Firebase Auth -> save @username and move to PIN
  const handleContinueSignedIn = async () => {
    if (!firebaseUser) return;
    setAuthError('');
    setBusy(true);
    try {
      await reserveHandleAndProceedToPin(firebaseUser);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setUsername('');
    setAuthError('');
  };

  const submitPin = async (digitsArr = pinDigits) => {
    const entered = digitsArr.join('');
    if (entered.length !== 4) {
      setPinFeedback({ type: 'warn', text: 'Please enter all 4 digits.' });
      return;
    }
    if (!firebaseUser) {
      setStep(1);
      setAuthError('Please log in with Google or Email first.');
      return;
    }

    setBusy(true);
    try {
      const resolvedHandle =
        cleanHandle ||
        sanitizeHandle(existingIdentity?.username || '') ||
        sanitizeHandle(firebaseUser.email?.split('@')[0] || 'scholar');

      const identityObj = {
        email: (firebaseUser.email || email || '').toLowerCase(),
        uid: firebaseUser.uid,
        username: resolvedHandle,
        provider: firebaseUser.providerData?.[0]?.providerId || 'firebase',
        photoURL: firebaseUser.photoURL || ''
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
            {step === 1 ? 'Step 1 of 2 · Firebase Login' : 'Step 2 of 2 · 4-Digit PIN'}
          </span>
        </div>

        {/* STEP 1: REAL GOOGLE / EMAIL+PASSWORD LOGIN + UNIQUE @USERNAME */}
        {step === 1 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <h3 className="gate-heading">Sign In to Study Workspace</h3>
              <p className="gate-sub">
                Authenticate with your Google account or Email &amp; Password, then claim your unique @username.
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '0.85rem',
                  background: 'rgba(244, 63, 94, 0.14)',
                  border: '1px solid rgba(251, 113, 133, 0.5)',
                  color: '#fb7185',
                  fontSize: '0.75rem',
                  lineHeight: 1.45
                }}
              >
                Firebase env keys (`VITE_FIREBASE_*`) are missing on this site. Add them in Netlify → Environment variables and redeploy.
              </div>
            )}

            {authError && (
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '0.85rem',
                  background: 'rgba(244, 63, 94, 0.14)',
                  border: '1px solid rgba(251, 113, 133, 0.5)',
                  color: '#fb7185',
                  fontSize: '0.75rem',
                  lineHeight: 1.45
                }}
              >
                {authError}
              </div>
            )}

            {firebaseUser ? (
              /* Signed into Firebase — pick/confirm @username and proceed */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div
                  style={{
                    padding: '0.7rem 0.9rem',
                    borderRadius: '0.85rem',
                    background: 'rgba(45, 212, 191, 0.1)',
                    border: '1px solid rgba(45, 212, 191, 0.35)',
                    fontSize: '0.78rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#2dd4bf' }}>Signed in via Firebase</div>
                    <div style={{ opacity: 0.82, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {firebaseUser.email || firebaseUser.uid}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    style={{
                      background: 'none',
                      border: '1px solid var(--chat-border)',
                      color: 'inherit',
                      borderRadius: '0.6rem',
                      padding: '0.28rem 0.55rem',
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    Switch
                  </button>
                </div>

                <div className="gate-field">
                  <label className="gate-label">Your Unique @username</label>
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
                  disabled={cleanHandle.length < 3 || handleStatus.state === 'err' || busy}
                  onClick={handleContinueSignedIn}
                >
                  {busy ? 'Saving handle...' : 'Continue to 4-Digit PIN →'}
                </button>
              </div>
            ) : (
              /* Not signed in yet: Log In / Sign Up / Google */
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
                  {[
                    { id: 'login', label: 'Log In' },
                    { id: 'signup', label: 'Sign Up' },
                    { id: 'google', label: 'Google' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`bg-tab-btn ${authTab === t.id ? 'active' : ''}`}
                      style={{ padding: '0.5rem 0.4rem', textAlign: 'center' }}
                      onClick={() => {
                        setAuthTab(t.id);
                        setAuthError('');
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {authTab === 'google' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', paddingTop: '0.25rem' }}>
                    <div className="gate-field">
                      <label className="gate-label">Preferred @username (optional for returning users)</label>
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
                      <span>{busy ? 'Opening Google Account Picker...' : 'Continue with Google Account'}</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEmailAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <div className="gate-field">
                      <label className="gate-label">Email Address</label>
                      <input
                        type="email"
                        className="gate-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div className="gate-field">
                      <label className="gate-label">Password</label>
                      <input
                        type="password"
                        className="gate-input"
                        placeholder={authTab === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                    </div>

                    {authTab === 'signup' && (
                      <div className="gate-field">
                        <label className="gate-label">Confirm Password</label>
                        <input
                          type="password"
                          className="gate-input"
                          placeholder="Re-enter password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          minLength={6}
                        />
                      </div>
                    )}

                    <div className="gate-field">
                      <label className="gate-label">
                        Custom @username {authTab === 'login' ? '(for first-time setup)' : ''}
                      </label>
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
                          required={authTab === 'signup'}
                        />
                      </div>
                      <p className={`handle-feedback ${handleStatus.state === 'idle' || handleStatus.state === 'checking' ? 'muted' : handleStatus.state}`}>
                        {handleStatus.message}
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="gate-primary-btn"
                      disabled={busy}
                    >
                      {busy
                        ? authTab === 'signup'
                          ? 'Creating Account...'
                          : 'Logging In...'
                        : authTab === 'signup'
                        ? 'Create Account & Continue →'
                        : 'Log In & Continue →'}
                    </button>
                  </form>
                )}
              </>
            )}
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
                  ? `Enter your 4-digit PIN to unlock @${cleanHandle || existingIdentity?.username || 'scholar'}'s workspace.`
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
                ← Account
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
