import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../ThemeContext';
import API_BASE_URL from '../config';

const Login = () => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { theme, themeKey } = useTheme();
  const isDark = themeKey !== 'light';

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await axios.post(`${API_BASE_URL}/api/login`, { password }, { withCredentials: true });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        navigate('/dashboard');
      }
    } catch (err) {
      setError('Incorrect password. Please try again.');
    }
    setLoading(false);
  };

  return (
    <>
      <style>{`
        .login-bg {
          min-height: 100vh;
          background: ${theme.bg};
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 2rem; position: relative; overflow: hidden;
        }
        .login-bg::before {
          content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
          background: ${isDark ? `radial-gradient(circle at 30% 50%, rgba(99,102,241,0.08) 0%, transparent 50%),
                      radial-gradient(circle at 70% 80%, rgba(168,85,247,0.06) 0%, transparent 50%)` : 'none'};
          animation: ${isDark ? 'bg-drift 25s linear infinite' : 'none'};
        }
        @keyframes bg-drift { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }

        .login-card {
          position: relative; z-index: 1;
          background: ${theme.cardBg}; backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
          border: 1px solid ${theme.cardBorder}; border-radius: 24px;
          padding: 2.5rem; max-width: 420px; width: 100%; text-align: center;
          box-shadow: 0 25px 60px rgba(0,0,0,0.3);
        }
        .login-icon { width: 72px; height: 72px; margin: 0 auto 1.25rem; }
        .login-card h2 { color: ${theme.text}; font-weight: 800; font-size: 1.5rem; margin-bottom: .3rem; }
        .login-card .sub { color: ${theme.textMuted}; font-size: .88rem; margin-bottom: 1.75rem; }

        .login-input {
          width: 100%; padding: .85rem 1.1rem; border-radius: 14px; font-size: .95rem;
          background: ${theme.inputBg}; border: 1px solid ${theme.inputBorder};
          color: ${theme.inputText}; outline: none; transition: all .25s; margin-bottom: 1rem;
        }
        .login-input::placeholder { color: ${theme.inputPlaceholder}; }
        .login-input:focus { border-color: ${theme.accent}80; background: ${theme.hoverBg}; box-shadow: 0 0 0 3px ${theme.accent}25; }

        .login-btn {
          width: 100%; padding: .85rem; border-radius: 14px; font-weight: 700; font-size: .95rem;
          border: none; cursor: pointer; transition: all .25s;
          background: ${theme.accentGradient}; color: #fff;
          box-shadow: 0 8px 30px rgba(102,126,234,0.3);
        }
        .login-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(102,126,234,0.45); }
        .login-btn:disabled { opacity: .6; cursor: not-allowed; }

        .login-error {
          background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.25); border-radius: 12px;
          color: #ef4444; padding: .6rem 1rem; font-size: .85rem; margin-bottom: 1rem;
        }

        .back-link {
          position: relative; z-index: 1; margin-top: 1.75rem;
          color: ${theme.textMuted}; text-decoration: none; font-size: .85rem; transition: color .2s;
        }
        .back-link:hover { color: ${theme.textSecondary}; }

        .fade-up { animation: fade-up .6s ease forwards; opacity: 0; }
        .d1{animation-delay:.1s} .d2{animation-delay:.2s} .d3{animation-delay:.3s}
        @keyframes fade-up { 0%{opacity:0;transform:translateY(14px)} 100%{opacity:1;transform:translateY(0)} }

        @media (max-width: 480px) {
          .login-bg { padding: 1rem; }
          .login-card { padding: 1.75rem 1.25rem; border-radius: 18px; }
          .login-icon { width: 56px; height: 56px; margin-bottom: 1rem; }
          .login-card h2 { font-size: 1.3rem; }
          .login-card .sub { font-size: .82rem; margin-bottom: 1.25rem; }
          .login-input { padding: .75rem .9rem; font-size: .9rem; }
          .login-btn { padding: .75rem; font-size: .9rem; }
        }
      `}</style>

      <div className="login-bg">
        <div className="login-card">
          <div className="login-icon fade-up d1">
            <svg viewBox="0 0 72 72" fill="none">
              <rect x="4" y="4" width="64" height="64" rx="18" fill="rgba(129,140,248,0.12)" stroke="rgba(129,140,248,0.3)" strokeWidth="1.5"/>
              <path d="M36 22v6M36 44v-4M28 36h-6M50 36h-4M30.3 26.3l-4-4M45.7 41.7l-4-4M41.7 26.3l4-4M26.3 41.7l4-4" stroke="#818cf8" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="36" cy="36" r="6" stroke="#818cf8" strokeWidth="2"/>
            </svg>
          </div>
          <h2 className="fade-up d1">Admin Access</h2>
          <p className="sub fade-up d2">Enter your admin password to continue</p>

          {error && <div className="login-error fade-up">{error}</div>}

          <form onSubmit={handleLogin}>
            <input
              type="password"
              className="login-input fade-up d2"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              autoFocus
            />
            <button type="submit" className="login-btn fade-up d3" disabled={loading || !password}>
              {loading ? 'Authenticating...' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>

        <Link to="/" className="back-link">&larr; Back to Home</Link>
      </div>
    </>
  );
};

export default Login;