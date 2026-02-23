import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

const Verify = () => {
  const { uuid } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [searchMode, setSearchMode] = useState(!uuid);

  useEffect(() => {
    if (!uuid) {
      setSearchMode(true);
      setLoading(false);
      return;
    }
    setSearchMode(false);
    setLoading(true);
    setError(false);
    setData(null);
    axios
      .get(`${API_BASE_URL}/api/verify/${uuid}`)
      .then((res) => { setData(res.data); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [uuid]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchId.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      <style>{`
        .verify-bg {
          min-height: 100vh;
          background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 2rem; position: relative; overflow: hidden;
        }
        .verify-bg::before {
          content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
          background: radial-gradient(circle at 30% 50%, rgba(99,102,241,0.08) 0%, transparent 50%),
                      radial-gradient(circle at 70% 80%, rgba(168,85,247,0.06) 0%, transparent 50%);
          animation: bg-drift 25s linear infinite;
        }
        @keyframes bg-drift { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }

        .verify-card {
          position: relative; z-index: 1;
          background: rgba(255,255,255,0.05); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 24px;
          padding: 2.5rem 2.5rem 2rem; max-width: 520px; width: 100%; text-align: center;
          box-shadow: 0 25px 60px rgba(0,0,0,0.3);
        }
        .verify-card.success { border-color: rgba(52,211,153,0.25); }
        .verify-card.fail    { border-color: rgba(239,68,68,0.25); }

        .shield-icon { width: 96px; height: 96px; margin: 0 auto 1.25rem; animation: pop-in .5s cubic-bezier(.175,.885,.32,1.275); }
        @keyframes pop-in { 0%{transform:scale(0);opacity:0} 100%{transform:scale(1);opacity:1} }
        @keyframes draw-check { to { stroke-dashoffset: 0; } }

        .fade-up { animation: fade-up .6s ease forwards; opacity: 0; }
        .d1{animation-delay:.1s} .d2{animation-delay:.2s} .d3{animation-delay:.35s} .d4{animation-delay:.5s}
        @keyframes fade-up { 0%{opacity:0;transform:translateY(14px)} 100%{opacity:1;transform:translateY(0)} }

        .info-grid {
          background: rgba(255,255,255,0.04); border-radius: 16px; padding: .5rem 1.25rem;
          border: 1px solid rgba(255,255,255,0.06); margin-bottom: 1.25rem;
        }
        .info-row { display:flex; justify-content:space-between; align-items:center; padding:.7rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .info-row:last-child { border-bottom: none; }
        .info-label { color: rgba(255,255,255,0.45); font-size: .82rem; display:flex; align-items:center; gap:.4rem; }
        .info-value { color: #fff; font-weight: 600; font-size: .92rem; text-align: right; max-width: 60%; word-break: break-word; }

        .cert-preview {
          border-radius: 14px; overflow: hidden; margin: 1.25rem 0;
          border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 8px 32px rgba(0,0,0,0.25);
        }
        .cert-preview img { width: 100%; display: block; }

        .vbtn {
          display: inline-flex; align-items: center; gap: .45rem;
          padding: .6rem 1.3rem; border-radius: 12px; font-weight: 600; font-size: .85rem;
          border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.07);
          color: #fff; cursor: pointer; transition: all .2s; text-decoration: none;
        }
        .vbtn:hover { background: rgba(255,255,255,0.14); transform: translateY(-1px); color:#fff; }
        .vbtn.primary { background: rgba(99,102,241,0.25); border-color: rgba(99,102,241,0.35); }
        .vbtn.primary:hover { background: rgba(99,102,241,0.4); }

        .verify-input {
          width: 100%; padding: .75rem 1rem; border-radius: 12px; font-size: .95rem;
          border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.06);
          color: #fff; outline: none; transition: all .2s; font-family: monospace;
        }
        .verify-input::placeholder { color: rgba(255,255,255,0.3); font-family: inherit; }
        .verify-input:focus { border-color: rgba(99,102,241,0.5); background: rgba(255,255,255,0.08); box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }

        .spinner-v { width:44px;height:44px;border:3px solid rgba(255,255,255,0.1);border-top-color:#818cf8;border-radius:50%;animation:spin .75s linear infinite; }
        @keyframes spin { to{transform:rotate(360deg)} }

        .brand { position:relative;z-index:1;color:rgba(255,255,255,0.25);text-decoration:none;font-size:.78rem;margin-top:1.75rem;transition:color .2s; }
        .brand:hover { color:rgba(255,255,255,0.5); }

        .status-pill { display:inline-block; border-radius:20px; padding:.25rem .9rem; margin-bottom:.75rem; font-weight:700; font-size:.75rem; text-transform:uppercase; letter-spacing:1px; }
        .status-pill.ok { background:rgba(52,211,153,0.13); border:1px solid rgba(52,211,153,0.3); color:#34d399; }
        .status-pill.err { background:rgba(239,68,68,0.13); border:1px solid rgba(239,68,68,0.3); color:#ef4444; }

        @media (max-width: 480px) {
          .verify-bg { padding: 1rem; }
          .verify-card { padding: 1.5rem 1.25rem 1.25rem; border-radius: 18px; }
          .shield-icon { width: 72px; height: 72px; margin-bottom: 1rem; }
          .info-grid { padding: .35rem .85rem; }
          .info-row { flex-direction: column; align-items: flex-start; gap: .2rem; padding: .55rem 0; }
          .info-value { text-align: left; max-width: 100%; font-size: .85rem; }
          .info-label { font-size: .78rem; }
          .vbtn { padding: .5rem 1rem; font-size: .8rem; }
        }
      `}</style>

      <div className="verify-bg">
        <div className={`verify-card ${data?.valid ? 'success' : error ? 'fail' : ''}`}>

          {/* ── SEARCH MODE ── */}
          {searchMode && !loading && (
            <>
              <div className="shield-icon">
                <svg viewBox="0 0 100 100" fill="none">
                  <path d="M50 5 L90 25 V55 C90 75 70 92 50 98 C30 92 10 75 10 55 V25Z" fill="rgba(99,102,241,0.12)" stroke="#818cf8" strokeWidth="2.5"/>
                  <circle cx="45" cy="42" r="16" stroke="#818cf8" strokeWidth="3.5" fill="none"/>
                  <path d="M56 54L68 66" stroke="#818cf8" strokeWidth="3.5" strokeLinecap="round"/>
                </svg>
              </div>

              <h2 className="fade-up d1" style={{ color:'#fff', fontWeight:800, fontSize:'1.45rem', marginBottom:'.25rem' }}>
                Verify Certificate
              </h2>
              <p className="fade-up d1" style={{ color:'rgba(255,255,255,0.4)', fontSize:'.84rem', marginBottom:'1.5rem' }}>
                Enter your certificate ID to verify its authenticity.
              </p>

              <form onSubmit={handleSearch} className="fade-up d2" style={{ marginBottom: '1.25rem' }}>
                <input
                  type="text"
                  className="verify-input"
                  placeholder="e.g. CERT-1707533524542-6435"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="vbtn primary" style={{ width: '100%', justifyContent: 'center', marginTop: '.75rem' }}
                  disabled={!searchId.trim()}>
                  🔍 Verify Certificate
                </button>
              </form>

              <p className="fade-up d3" style={{ color:'rgba(255,255,255,0.3)', fontSize:'.75rem', margin: 0 }}>
                The certificate ID can be found at the bottom of your certificate.
              </p>

              <div className="fade-up d4" style={{ marginTop: '1rem' }}>
                <Link to="/" className="vbtn">← Home</Link>
              </div>
            </>
          )}

          {/* ── LOADING ── */}
          {loading && (
            <div style={{ padding: '2.5rem 0' }}>
              <div className="spinner-v" style={{ margin: '0 auto 1.25rem' }} />
              <p style={{ color: 'rgba(255,255,255,0.4)', margin: 0 }}>Verifying certificate…</p>
            </div>
          )}

          {/* ── ERROR ── */}
          {error && (
            <>
              <div className="shield-icon">
                <svg viewBox="0 0 100 100" fill="none">
                  <path d="M50 5 L90 25 V55 C90 75 70 92 50 98 C30 92 10 75 10 55 V25Z" fill="rgba(239,68,68,0.12)" stroke="#ef4444" strokeWidth="2.5"/>
                  <path d="M35 35L65 65M65 35L35 65" stroke="#ef4444" strokeWidth="4" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="status-pill err">✕ Invalid</div>
              <h2 className="fade-up d1" style={{ color:'#ef4444', fontWeight:800, fontSize:'1.5rem', marginBottom:'.4rem' }}>
                Verification Failed
              </h2>
              <p className="fade-up d2" style={{ color:'rgba(255,255,255,0.45)', marginBottom:'1.5rem', fontSize:'.9rem' }}>
                This certificate is invalid, revoked, or does not exist in our system.
              </p>
              <div className="fade-up d3 info-grid" style={{ borderColor:'rgba(239,68,68,0.15)' }}>
                <div className="info-row" style={{ borderBottom:'none' }}>
                  <span className="info-label">Certificate ID</span>
                  <span style={{ color:'rgba(255,255,255,0.35)', fontFamily:'monospace', fontSize:'.78rem' }}>{uuid}</span>
                </div>
              </div>
              <div className="fade-up d4">
                <Link to="/verify" className="vbtn" style={{ marginRight: '.5rem' }}>🔍 Try Another</Link>
                <Link to="/" className="vbtn primary">← Back to Home</Link>
              </div>
            </>
          )}

          {/* ── SUCCESS ── */}
          {data && data.valid && (
            <>
              <div className="shield-icon">
                <svg viewBox="0 0 100 100" fill="none">
                  <path d="M50 5 L90 25 V55 C90 75 70 92 50 98 C30 92 10 75 10 55 V25Z" fill="rgba(52,211,153,0.12)" stroke="#34d399" strokeWidth="2.5"/>
                  <path d="M30 52L45 67L72 37" stroke="#34d399" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ strokeDasharray:60, strokeDashoffset:60, animation:'draw-check .6s .3s ease forwards' }}/>
                </svg>
              </div>

              <div className="status-pill ok">✓ Verified</div>

              <h2 className="fade-up d1" style={{ color:'#fff', fontWeight:800, fontSize:'1.45rem', marginBottom:'.25rem' }}>
                Certificate Authenticated
              </h2>
              <p className="fade-up d1" style={{ color:'rgba(255,255,255,0.4)', fontSize:'.84rem', marginBottom:'1.25rem' }}>
                This certificate has been verified as authentic and valid.
              </p>

              {/* Certificate Image Preview */}
              {data.cert_image && uuid !== 'demo' && !imgError && (
                <div className="cert-preview fade-up d2">
                  <img src={`${API_BASE_URL}${data.cert_image}`} alt="Certificate"
                    onError={() => setImgError(true)} />
                </div>
              )}

              {/* Info Grid */}
              <div className="info-grid fade-up d2">
                <div className="info-row">
                  <span className="info-label"><span>👤</span> Issued To</span>
                  <span className="info-value">{data.recipient_name}</span>
                </div>
                <div className="info-row">
                  <span className="info-label"><span>🎓</span> Event</span>
                  <span className="info-value">{data.event_name}</span>
                </div>
                <div className="info-row">
                  <span className="info-label"><span>📅</span> Date</span>
                  <span className="info-value">{new Date(data.issue_date).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}</span>
                </div>
                <div className="info-row">
                  <span className="info-label"><span>🔑</span> ID</span>
                  <span className="info-value" style={{ fontFamily:'monospace', fontSize:'.72rem', color:'rgba(255,255,255,0.35)' }}>{uuid}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="fade-up d3" style={{ display:'flex', gap:'.65rem', justifyContent:'center', flexWrap:'wrap' }}>
                <button className="vbtn" onClick={copyLink}>
                  {copied ? '✓ Copied!' : '📋 Copy Link'}
                </button>
                <Link to="/verify" className="vbtn">🔍 Verify Another</Link>
                <Link to="/" className="vbtn primary">← Home</Link>
              </div>
            </>
          )}
        </div>

        <Link to="/" className="brand">Powered by <strong>CertifyHub</strong></Link>
      </div>
    </>
  );
};

export default Verify;