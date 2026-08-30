import React, { useState } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from '../firebase';
import { Mail, Lock, Phone, KeyRound, X, AlertCircle, Sparkles, UserPlus, LogIn } from 'lucide-react';

export default function AuthModal({ onClose, onAuthSuccess }) {
  // Mode: 'login', 'signup', 'google', 'phone'
  const [authMode, setAuthMode] = useState('login');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Phone OTP state
  const [phoneNumber, setPhoneNumber] = useState('+91');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isInvalidApiKey, setIsInvalidApiKey] = useState(false);

  const switchMode = (mode) => {
    setAuthMode(mode);
    setError('');
    setIsInvalidApiKey(false);
  };

  // Helper for Demo Quick Entry fallback if needed
  const handleDemoQuickEntry = async (demoEmail = 'user@dsa-notes.com') => {
    try {
      const anonCred = await signInAnonymously(auth);
      onAuthSuccess(anonCred.user);
    } catch (err) {
      console.warn('Anonymous auth fallback:', err);
      const mockUser = {
        uid: `user_${Date.now()}`,
        email: demoEmail,
        displayName: demoEmail.split('@')[0],
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(demoEmail)}`
      };
      onAuthSuccess(mockUser);
    }
  };

  // 1. Email Login Handler (Sign In)
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsInvalidApiKey(false);

    if (!email || !password) {
      setError('Please enter your registered Email and Password.');
      return;
    }
    setLoading(true);

    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      onAuthSuccess(userCred.user);
    } catch (err) {
      console.error('Login error:', err);
      if (err.code === 'auth/api-key-not-valid' || err.message.includes('api-key-not-valid')) {
        setIsInvalidApiKey(true);
        setError('Firebase API Key is invalid or not enabled in Console.');
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError('Account not found or password incorrect. If new user, click "Sign Up" above.');
      } else {
        setError(err.message.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Email Registration Handler (Sign Up)
  const handleEmailSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setIsInvalidApiKey(false);

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);

    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      onAuthSuccess(userCred.user);
    } catch (err) {
      console.error('Sign Up error:', err);
      if (err.code === 'auth/api-key-not-valid' || err.message.includes('api-key-not-valid')) {
        setIsInvalidApiKey(true);
        setError('Firebase API Key is invalid or not enabled in Console.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered! Please click "Log In" above to sign in.');
      } else {
        setError(err.message.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  // 3. Google Account Picker Sign-In (Shows all accounts on device)
  const handleGoogleAuth = async () => {
    setError('');
    setIsInvalidApiKey(false);
    setLoading(true);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      onAuthSuccess(result.user);
    } catch (err) {
      console.error('Google Auth error:', err);
      if (err.code === 'auth/api-key-not-valid' || err.message.includes('api-key-not-valid')) {
        setIsInvalidApiKey(true);
        setError('Firebase API Key is invalid or not enabled in Console.');
      } else {
        setError(err.message.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  // 4. Send Phone SMS OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setIsInvalidApiKey(false);

    if (!phoneNumber || phoneNumber.length < 10) {
      setError('Please enter a valid phone number with country code (e.g. +919876543210).');
      return;
    }
    setLoading(true);

    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible'
        });
      }
      const appVerifier = window.recaptchaVerifier;
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(confirmation);
      setOtpSent(true);
    } catch (err) {
      console.error('Phone OTP send error:', err);
      if (err.code === 'auth/api-key-not-valid' || err.message.includes('api-key-not-valid')) {
        setIsInvalidApiKey(true);
        setError('Firebase API Key is invalid or not enabled in Console.');
      } else {
        setError(err.message.replace('Firebase: ', ''));
      }
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    } finally {
      setLoading(false);
    }
  };

  // 5. Verify Phone OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!otpCode || otpCode.length < 6) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }
    setLoading(true);

    try {
      const result = await confirmationResult.confirm(otpCode);
      onAuthSuccess(result.user);
    } catch (err) {
      console.error('OTP Verification error:', err);
      setError('Invalid OTP code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div id="recaptcha-container"></div>
      <div className="modal-card" style={{ maxWidth: '460px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 className="modal-header-title" style={{ textAlign: 'left', fontSize: '1.25rem' }}>
            {authMode === 'login' ? '🔑 Member Login' : authMode === 'signup' ? '✨ Create Account' : '🔒 Authenticate User'}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Auth Provider Mode Navigation Tabs */}
        <div className="auth-tabs">
          <button
            className={`auth-tab-btn ${authMode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            <LogIn size={15} />
            <span>Log In</span>
          </button>

          <button
            className={`auth-tab-btn ${authMode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            <UserPlus size={15} />
            <span>Sign Up</span>
          </button>

          <button
            className={`auth-tab-btn ${authMode === 'google' ? 'active' : ''}`}
            onClick={() => switchMode('google')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Google</span>
          </button>

          <button
            className={`auth-tab-btn ${authMode === 'phone' ? 'active' : ''}`}
            onClick={() => switchMode('phone')}
          >
            <Phone size={15} />
            <span>Phone OTP</span>
          </button>
        </div>

        {error && (
          <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.825rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
            {isInvalidApiKey && (
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => handleDemoQuickEntry(email || 'student@dsa-notes.com')}
                style={{ marginTop: '4px', padding: '0.6rem', fontSize: '0.85rem', background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', color: '#ffffff', boxShadow: 'none' }}
              >
                ⚡ Continue in Quick Demo Mode
              </button>
            )}
          </div>
        )}

        {/* 1. LOGIN FORM (Existing Registered Users) */}
        {authMode === 'login' && (
          <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  className="form-input icon-padded"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  className="form-input icon-padded"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Logging in...' : 'Log In & Continue'}
            </button>

            <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontWeight: 700, cursor: 'pointer' }}
              >
                Sign Up Here
              </button>
            </div>
          </form>
        )}

        {/* 2. SIGN UP FORM (New Users) */}
        {authMode === 'signup' && (
          <form onSubmit={handleEmailSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  className="form-input icon-padded"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Create Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  className="form-input icon-padded"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  className="form-input icon-padded"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Creating Account...' : 'Sign Up & Register'}
            </button>

            <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontWeight: 700, cursor: 'pointer' }}
              >
                Log In
              </button>
            </div>
          </form>
        )}

        {/* 3. GOOGLE ACCOUNT SELECTOR (Shows all active accounts on device) */}
        {authMode === 'google' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'center', padding: '0.5rem 0' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Click below to choose from all active Google accounts logged into your device.
            </p>
            <button
              type="button"
              className="btn-primary-action"
              onClick={handleGoogleAuth}
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', background: '#ffffff', color: '#0f172a', border: '1px solid var(--border-color)' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{loading ? 'Opening Google Account Chooser...' : 'Select Google Account'}</span>
            </button>
          </div>
        )}

        {/* 4. PHONE SMS OTP */}
        {authMode === 'phone' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {!otpSent ? (
              <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Phone Number (With Country Code)</label>
                  <div className="input-with-icon">
                    <Phone size={18} className="input-icon" />
                    <input
                      type="tel"
                      className="form-input icon-padded"
                      placeholder="+919876543210"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary-action" disabled={loading}>
                  {loading ? 'Sending OTP...' : 'Send SMS Verification Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Enter 6-Digit SMS Code</label>
                  <div className="input-with-icon">
                    <KeyRound size={18} className="input-icon" />
                    <input
                      type="text"
                      className="form-input icon-padded"
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      maxLength={6}
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary-action" disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify OTP & Proceed'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Instant Demo Entry Option */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem', marginTop: '0.5rem', textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => handleDemoQuickEntry()}
            style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Sparkles size={14} />
            <span>Instant Quick Entry (Skip Auth)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
