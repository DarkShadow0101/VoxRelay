import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Eye, EyeOff, Mail, Lock, User, CheckCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { SCENE_PALETTES, applySceneCssVariables } from '../utils/sceneThemes';
import { MoodAvatar, MOODS } from './MoodAvatar';

const LoginPage = () => {
  const [formMode, setFormMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
  });
  const [passwordError, setPasswordError] = useState('');

  // Scene-Adaptive Preview Controls on Login
  const [sceneKey, setSceneKey] = useState(() => localStorage.getItem('vox_scene') || 'shrine');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('vox_dark') === 'true');
  const [mood, setMood] = useState(() => localStorage.getItem('vox_mood') || 'chill');

  const [captchaText, setCaptchaText] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const canvasRef = useRef(null);

  const { login, signup, sendVerificationEmail, error, setError } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    applySceneCssVariables({ sceneKey, darkMode, blendModeKey: 'soft' });
    localStorage.setItem('vox_scene', sceneKey);
    localStorage.setItem('vox_dark', String(darkMode));
  }, [sceneKey, darkMode]);

  useEffect(() => {
    localStorage.setItem('vox_mood', mood);
  }, [mood]);

  const generateCaptcha = () => {
    const randomString = Math.random().toString(36).substring(2, 8).toUpperCase();
    setCaptchaText(randomString);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = darkMode ? '#152028' : '#fff7ee';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = darkMode ? '#f8fafc' : '#17172b';

    for (let i = 0; i < randomString.length; i++) {
      const char = randomString[i];
      const x = 15 + i * 21;
      const y = 31 + Math.random() * 6 - 3;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.35);
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
      ctx.stroke();
    }

    setCaptchaImage(canvas.toDataURL());
  };

  useEffect(() => {
    generateCaptcha();
  }, [darkMode]);

  const validatePassword = (password) => {
    if (password.length < 14) return 'Password must be at least 14 characters long.';
    if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter.';
    if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter.';
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      return 'Password must contain at least one special character.';
    }
    return '';
  };

  const clearFormState = () => {
    setError('');
    setMessage('');
    setFormData({ email: '', password: '', confirmPassword: '', name: '' });
    setCaptchaInput('');
    setPasswordError('');
    generateCaptcha();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (captchaInput.toLowerCase() !== captchaText.toLowerCase()) {
      setError('CAPTCHA does not match. Please try again.');
      generateCaptcha();
      setCaptchaInput('');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');
    setPasswordError('');

    try {
      if (formMode === 'login') {
        await login(formData.email, formData.password);
        navigate('/dashboard');
      } else {
        if (formData.password !== formData.confirmPassword) {
          setPasswordError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const validationError = validatePassword(formData.password);
        if (validationError) {
          setPasswordError(validationError);
          setLoading(false);
          return;
        }
        await signup(formData.email, formData.password, formData.name);
        setMessage('Account created! Please check your email to verify your account.');
      }
    } catch (err) {
      if (err.message.includes('auth/email-not-verified')) {
        setError('Your email is not verified. Please check your inbox for a verification link.');
        setMessage(null);
      } else {
        setError(err.message);
      }
      generateCaptcha();
      setCaptchaInput('');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await sendPasswordResetEmail(auth, formData.email);
      setMessage('If an account exists for this email, a password reset link has been sent.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await sendVerificationEmail();
      setMessage('Verification email sent again! Check your inbox.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (formMode === 'signup' && e.target.name === 'password') {
      setPasswordError(validatePassword(e.target.value));
    }
  };

  const cycleMood = () => {
    const keys = Object.keys(MOODS);
    const next = keys[(keys.indexOf(mood) + 1) % keys.length];
    setMood(next);
  };

  const activeScene = SCENE_PALETTES[sceneKey] || SCENE_PALETTES.shrine;
  const inputStyle = {
    background: 'var(--panel-alt)',
    borderColor: 'var(--border-line)',
    color: 'var(--text-main)',
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-4 sm:p-6"
      style={{ backgroundColor: 'var(--shell-bg)', color: 'var(--text-main)' }}
    >
      {/* Top Bar */}
      <div className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={cycleMood}
            title="Click to cycle your cartoon mood"
            className="w-11 h-11 rounded-2xl toon-btn btn-acc flex items-center justify-center relative"
          >
            <div className="bob">
              <MoodAvatar mood={mood} />
            </div>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight">VoxRelay</span>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-black border-2"
                style={{
                  background: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderColor: 'var(--border-line)',
                }}
              >
                {MOODS[mood]?.emoji} {MOODS[mood]?.name}
              </span>
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Theme: {activeScene.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5">
            {Object.values(SCENE_PALETTES).map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSceneKey(s.key)}
                title={s.name}
                className="w-8 h-6 rounded-md border-2 bg-cover bg-center transition-transform hover:scale-105"
                style={{
                  backgroundImage: `url(${s.url})`,
                  borderColor: sceneKey === s.key ? 'var(--btn-primary-bg)' : 'var(--border-line)',
                  transform: sceneKey === s.key ? 'scale(1.1)' : 'scale(1)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="flex items-center gap-1 p-1 rounded-full toon-btn btn-sec"
            title="Switch Light / Dark Mode"
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
              style={
                !darkMode
                  ? {
                      background: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                      border: '1px solid var(--border-line)',
                    }
                  : {}
              }
            >
              ☀️
            </span>
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
              style={
                darkMode
                  ? {
                      background: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                      border: '1px solid var(--border-line)',
                    }
                  : {}
              }
            >
              🌙
            </span>
          </button>
        </div>
      </div>

      {/* Main Centered Split Frame */}
      <div className="flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-5xl app-frame rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Scenic Preview Left Stage */}
          <div className="lg:col-span-6 chat-scenic min-h-[260px] lg:min-h-[520px] flex flex-col justify-between p-6 sm:p-8 relative">
            <div className="chat-scenic-blend" />

            <div className="relative z-10 flex items-center justify-between">
              <span
                className="px-3 py-1 rounded-full border-2 text-xs font-black mono-tag"
                style={{
                  background: 'var(--panel-bg)',
                  borderColor: 'var(--border-line)',
                }}
              >
                VOXRELAY CHAT &amp; CALLS
              </span>
              <span
                className="px-3 py-1 rounded-full border-2 text-xs font-black"
                style={{
                  background: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderColor: 'var(--border-line)',
                }}
              >
                {activeScene.short}
              </span>
            </div>

            <div
              className="relative z-10 p-5 rounded-2xl border-2 space-y-2 backdrop-blur-md"
              style={{
                background: 'var(--panel-glass)',
                borderColor: 'var(--border-line)',
              }}
            >
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                Private chats, mood avatars &amp; instant video calls.
              </h1>
              <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                Pick any scenic world and watch the entire app adapt around your vibe.
              </p>
            </div>
          </div>

          {/* Auth Form Right Stage */}
          <div
            className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center border-t-2 lg:border-t-0 lg:border-l-2"
            style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}
          >
            {formMode !== 'forgotPassword' && (
              <div className="grid grid-cols-2 gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setFormMode('login');
                    clearFormState();
                  }}
                  className={`py-2.5 rounded-xl text-xs font-black toon-btn ${
                    formMode === 'login' ? 'btn-prim' : 'btn-sec'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormMode('signup');
                    clearFormState();
                  }}
                  className={`py-2.5 rounded-xl text-xs font-black toon-btn ${
                    formMode === 'signup' ? 'btn-prim' : 'btn-sec'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <div className="mb-5">
              <h2 className="text-xl font-black">
                {formMode === 'login' && 'Welcome back'}
                {formMode === 'signup' && 'Create your account'}
                {formMode === 'forgotPassword' && 'Reset your password'}
              </h2>
              <p className="text-xs font-medium mt-1" style={{ color: 'var(--text-muted)' }}>
                {formMode === 'login' && 'Enter your email and passphrase to open your chats.'}
                {formMode === 'signup' && 'Use a strong 14+ character passphrase.'}
                {formMode === 'forgotPassword' && 'Enter your email to receive a reset link.'}
              </p>
            </div>

            {formMode === 'forgotPassword' ? (
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" />
                    <input
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      style={inputStyle}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-xl border-2 border-[#17172b] bg-red-100 text-red-900 text-xs font-bold">
                    {error}
                  </div>
                )}
                {message && !error && (
                  <div className="p-3 rounded-xl border-2 border-[#17172b] bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl text-sm font-black toon-btn btn-prim flex items-center justify-center gap-2"
                >
                  {loading ? <div className="spinner" /> : 'Send Reset Link'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {formMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Display Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" />
                      <input
                        type="text"
                        name="name"
                        placeholder="Your name"
                        value={formData.name}
                        onChange={handleInputChange}
                        style={inputStyle}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" />
                    <input
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      style={inputStyle}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold">Password</label>
                    {formMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormMode('forgotPassword');
                          setError('');
                          setMessage('');
                          setFormData((prev) => ({ ...prev, password: '' }));
                        }}
                        className="text-xs font-bold underline"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="••••••••••••••"
                      value={formData.password}
                      onChange={handleInputChange}
                      style={inputStyle}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {formMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        placeholder="Re-enter password"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        style={inputStyle}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                )}

                {formMode === 'signup' && formData.password && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        formData.password.length >= 14,
                        /[A-Z]/.test(formData.password),
                        /[a-z]/.test(formData.password),
                        /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(formData.password),
                      ].map((met, i) => (
                        <div
                          key={i}
                          className="h-1.5 rounded-full border border-[#17172b]"
                          style={{
                            background: met ? 'var(--btn-primary-bg)' : 'var(--panel-alt)',
                          }}
                        />
                      ))}
                    </div>
                    {passwordError && <p className="text-xs font-bold text-red-500">{passwordError}</p>}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1.5">Security Check</label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="flex items-center gap-2 shrink-0">
                      {captchaImage && (
                        <img
                          src={captchaImage}
                          alt="CAPTCHA"
                          className="rounded-xl border-2 w-[144px] h-[44px] object-cover"
                          style={{ borderColor: 'var(--border-line)' }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={generateCaptcha}
                        title="Refresh CAPTCHA"
                        className="p-2.5 rounded-xl toon-btn btn-sec"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Enter code"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      style={inputStyle}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold mono-tag uppercase focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-xl border-2 border-[#17172b] bg-red-100 text-red-900 text-xs font-bold">
                    {error}
                  </div>
                )}
                {message && !error && (
                  <div className="p-3 rounded-xl border-2 border-[#17172b] bg-emerald-100 text-emerald-900 text-xs font-bold space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>{message}</span>
                    </div>
                    {message.includes('verify your account') && (
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="underline font-black block"
                      >
                        Resend verification email
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || Boolean(passwordError)}
                  className="w-full py-2.5 rounded-xl text-sm font-black toon-btn btn-prim disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <div className="spinner" />
                  ) : (
                    <>
                      <span>{formMode === 'login' ? 'Enter Workspace' : 'Create Account'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {formMode === 'forgotPassword' && (
              <button
                type="button"
                onClick={() => {
                  setFormMode('login');
                  clearFormState();
                }}
                className="mt-4 text-xs font-bold underline text-center"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} width="144" height="44" style={{ display: 'none' }} />
      <footer className="text-center text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
        VoxRelay — Interactive Chat &amp; Calling
      </footer>
    </div>
  );
};

export default LoginPage;
