import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../ThemeContext';

const Home = () => {
  const { theme, themeKey, THEMES, setThemeKey } = useTheme();
  const isDark = themeKey !== 'light';

  return (
    <>
      <style>{`
        .home-bg {
          min-height: 100vh;
          background: ${theme.bg};
          display: flex; flex-direction: column; position: relative; overflow: hidden;
        }
        .home-bg::before {
          content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
          background: ${isDark ? `radial-gradient(circle at 30% 50%, rgba(99,102,241,0.08) 0%, transparent 50%),
                      radial-gradient(circle at 70% 80%, rgba(168,85,247,0.06) 0%, transparent 50%)` : 'none'};
          animation: ${isDark ? 'bg-drift 25s linear infinite' : 'none'};
        }
        @keyframes bg-drift { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }

        .home-nav {
          position: relative; z-index: 2;
          display: flex; justify-content: space-between; align-items: center;
          padding: 1.5rem 3rem;
        }
        .home-nav .brand { color: ${theme.text}; font-size: 1.5rem; font-weight: 800; text-decoration: none; letter-spacing: -0.5px; }
        .home-nav .brand span { color: ${theme.accent}; }
        .home-nav .nav-links { display: flex; gap: 1rem; align-items: center; }

        .hero {
          position: relative; z-index: 1;
          flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
          text-align: center; padding: 2rem;
        }
        .hero h1 { color: ${theme.text}; font-size: 3.5rem; font-weight: 800; margin-bottom: .75rem; line-height: 1.1; }
        .hero h1 span { background: ${theme.accentGradient}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .hero p {
          color: ${theme.textMuted}; font-size: 1.15rem; max-width: 540px; margin-bottom: 2rem; line-height: 1.7;
        }
        .hero-btns { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; }

        .hbtn {
          display: inline-flex; align-items: center; gap: .5rem;
          padding: .75rem 2rem; border-radius: 14px; font-weight: 700; font-size: .95rem;
          cursor: pointer; transition: all .25s; text-decoration: none; border: none;
        }
        .hbtn.primary {
          background: ${theme.accentGradient}; color: #fff;
          box-shadow: 0 8px 30px rgba(102,126,234,0.3);
        }
        .hbtn.primary:hover { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(102,126,234,0.45); color:#fff; }
        .hbtn.outline {
          background: ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}; color: ${theme.text};
          border: 1px solid ${theme.cardBorder};
        }
        .hbtn.outline:hover { background: ${theme.hoverBg}; transform: translateY(-2px); color:${theme.text}; }

        .features {
          position: relative; z-index: 1;
          display: flex; gap: 1.5rem; padding: 0 3rem 4rem; justify-content: center; flex-wrap: wrap;
        }
        .feature-card {
          background: ${theme.cardBg}; backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
          border: 1px solid ${theme.cardBorder}; border-radius: 20px;
          padding: 2rem; width: 280px; text-align: center; transition: all .3s;
        }
        .feature-card:hover { border-color: ${theme.accent}40; transform: translateY(-4px); background: ${theme.hoverBg}; }
        .feature-icon { font-size: 2.5rem; margin-bottom: 1rem; }
        .feature-card h3 { color: ${theme.text}; font-size: 1.1rem; font-weight: 700; margin-bottom: .5rem; }
        .feature-card p { color: ${theme.textMuted}; font-size: .88rem; line-height: 1.6; margin: 0; }

        .footer-brand { position: relative; z-index: 1; text-align: center; padding: 1.5rem; color: ${theme.textMuted}; font-size: .8rem; }

        .theme-toggle {
          background: ${theme.cardBg}; border: 1px solid ${theme.cardBorder}; border-radius: 10px;
          color: ${theme.text}; padding: .4rem .8rem; font-size: .8rem; cursor: pointer;
          transition: all .2s; display: flex; align-items: center; gap: .35rem;
        }
        .theme-toggle:hover { background: ${theme.hoverBg}; }

        .fade-in { animation: fadeUp .7s ease forwards; opacity: 0; }
        .fd1 { animation-delay: .1s; } .fd2 { animation-delay: .2s; } .fd3 { animation-delay: .35s; }
        .fd4 { animation-delay: .5s; } .fd5 { animation-delay: .65s; } .fd6 { animation-delay: .8s; }
        @keyframes fadeUp { 0%{opacity:0;transform:translateY(20px)} 100%{opacity:1;transform:translateY(0)} }

        @media (max-width: 768px) {
          .home-nav { padding: 1rem 1.25rem; flex-wrap: wrap; gap: .75rem; }
          .home-nav .brand { font-size: 1.25rem; }
          .home-nav .nav-links { gap: .5rem; }
          .hero { padding: 1.5rem 1rem; }
          .hero h1 { font-size: 2rem; }
          .hero p { font-size: .95rem; margin-bottom: 1.5rem; }
          .hero-btns { flex-direction: column; align-items: center; gap: .65rem; }
          .hbtn { width: 100%; max-width: 280px; justify-content: center; }
          .features { padding: 0 1rem 2rem; gap: 1rem; flex-direction: column; align-items: center; }
          .feature-card { width: 100%; max-width: 400px; }
        }

        @media (max-width: 480px) {
          .home-nav { padding: .75rem 1rem; }
          .home-nav .nav-links { width: 100%; justify-content: center; flex-wrap: wrap; }
          .hero h1 { font-size: 1.65rem; }
          .hero p { font-size: .88rem; }
          .hbtn { font-size: .85rem; padding: .65rem 1.5rem; }
          .features { padding: 0 .75rem 1.5rem; }
          .feature-card { padding: 1.5rem; }
        }
      `}</style>

      <div className="home-bg">
        <nav className="home-nav">
          <Link to="/" className="brand">Certify<span>Hub</span></Link>
          <div className="nav-links">
            <button className="theme-toggle" onClick={() => {
              const keys = Object.keys(THEMES);
              const idx = keys.indexOf(themeKey);
              setThemeKey(keys[(idx + 1) % keys.length]);
            }}>
              {themeKey === 'dark' ? '\uD83C\uDF19' : themeKey === 'light' ? '\u2600\uFE0F' : '\uD83D\uDD2E'} {THEMES[themeKey].label}
            </button>
            <Link to="/verify" className="hbtn outline" style={{ padding: '.5rem 1.2rem', fontSize: '.85rem' }}>Verify</Link>
            <Link to="/login" className="hbtn primary" style={{ padding: '.5rem 1.5rem', fontSize: '.85rem' }}>Admin Login</Link>
          </div>
        </nav>

        <div className="hero">
          <h1 className="fade-in fd1">Generate & Verify<br /><span>Certificates at Scale</span></h1>
          <p className="fade-in fd2">
            The modern platform for creating, issuing, and verifying digital certificates.
            Design beautifully, generate in bulk, and verify instantly with QR codes.
          </p>
          <div className="hero-btns fade-in fd3">
            <Link to="/login" className="hbtn primary">Get Started &rarr;</Link>
            <Link to="/verify" className="hbtn outline">Try Verification</Link>
          </div>
        </div>

        <div className="features">
          <div className="feature-card fade-in fd4">
            <div className="feature-icon">&#127912;</div>
            <h3>Visual Designer</h3>
            <p>Drag & drop canvas editor with custom fonts, colors, signatures, and preset templates.</p>
          </div>
          <div className="feature-card fade-in fd5">
            <div className="feature-icon">&#9889;</div>
            <h3>Bulk Generation</h3>
            <p>Upload an Excel file and generate thousands of personalized certificates with one click.</p>
          </div>
          <div className="feature-card fade-in fd6">
            <div className="feature-icon">&#128274;</div>
            <h3>QR Verification</h3>
            <p>Every certificate gets a unique QR code for instant authenticity verification.</p>
          </div>
        </div>

        <div className="footer-brand">Powered by <strong>CertifyHub</strong></div>
      </div>
    </>
  );
};

export default Home;