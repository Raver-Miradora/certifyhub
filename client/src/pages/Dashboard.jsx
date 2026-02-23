import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Group, Transformer } from 'react-konva';
import useImage from 'use-image'; 
import axios from 'axios'; 
import 'bootstrap/dist/css/bootstrap.min.css';
import { useTheme } from '../ThemeContext';
import API_BASE_URL from '../config';

const QR_PLACEHOLDER = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAAACXBIWXMAAAsTAAALEwEAmpwYAAABpElEQVR4nO3dS27DMAwE0Mw697+lz6BdFMhy+I0zM36QAEEcf4Ovb9/f39/fP/D7+4sxhuGYMQZjjDEYY4zBGGM4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMMYYjmPGGIwxxmCMMQZjjOE4ZozBGGMMxhhjMH4B9MwR5Dk3/IQAAAAASUVORK5CYII=";

// ── Font choices (web-safe, also available in node-canvas) ──
const FONT_OPTIONS = ['Arial','Times New Roman','Georgia','Verdana','Courier New','Trebuchet MS','Palatino','Impact'];

// ── Tabs ──
const TABS = { WORKSPACE: 'workspace', TEMPLATES: 'templates', HISTORY: 'history' };

// ── Helper: rounded rect path ──
const rrect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
};

// ── Default certificate backgrounds ──
const DEFAULT_CERT_TEMPLATES = [
  {
    id: 'classic', name: 'Classic Formal',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,w,h);
      // Outer navy border
      ctx.strokeStyle = '#1a3a5c'; ctx.lineWidth = 8; ctx.strokeRect(14,14,w-28,h-28);
      // Inner gold hairline
      ctx.strokeStyle = '#c9a84c'; ctx.lineWidth = 2; ctx.strokeRect(24,24,w-48,h-48);
      // Corner flourishes
      const cs = 30;
      [[28,28,1,1],[w-28,28,-1,1],[28,h-28,1,-1],[w-28,h-28,-1,-1]].forEach(([cx,cy,dx,dy])=>{
        ctx.strokeStyle='#c9a84c'; ctx.lineWidth=2; ctx.beginPath();
        ctx.moveTo(cx,cy+dy*cs); ctx.lineTo(cx,cy); ctx.lineTo(cx+dx*cs,cy); ctx.stroke();
      });
      // Header
      ctx.font = 'bold 26px Georgia'; ctx.fillStyle = '#1a3a5c'; ctx.textAlign = 'center';
      ctx.fillText('CERTIFICATE OF COMPLETION', w/2, 88);
      // Gold accent line
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(140,105); ctx.lineTo(w-140,105); ctx.stroke();
      // "Presented to" text
      ctx.font = 'italic 14px Georgia'; ctx.fillStyle = '#666';
      ctx.fillText('This certificate is proudly presented to', w/2, 170);
      // Name line
      ctx.strokeStyle='#1a3a5c'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(120,260); ctx.lineTo(w-120,260); ctx.stroke();
      // Footer text
      ctx.font = '12px Georgia'; ctx.fillStyle = '#999';
      ctx.fillText('In recognition of outstanding achievement', w/2, 340);
      // Bottom gold line
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(200,h-65); ctx.lineTo(w-200,h-65); ctx.stroke();
      ctx.textAlign = 'start';
    }
  },
  {
    id: 'modern', name: 'Modern Purple',
    draw: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0,0,w,h);
      grad.addColorStop(0,'#667eea'); grad.addColorStop(1,'#764ba2');
      ctx.fillStyle = grad; ctx.fillRect(0,0,w,h);
      // White content area
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; rrect(ctx,35,25,w-70,h-50,14); ctx.fill();
      // Left accent strip  
      const sg = ctx.createLinearGradient(0,0,0,h);
      sg.addColorStop(0,'#667eea'); sg.addColorStop(1,'#764ba2');
      ctx.fillStyle = sg; ctx.fillRect(35,25,7,h-50);
      // Header
      ctx.font = 'bold 24px Arial'; ctx.fillStyle = '#764ba2'; ctx.textAlign = 'center';
      ctx.fillText('CERTIFICATE OF ACHIEVEMENT', w/2, 80);
      // Thin line
      ctx.strokeStyle='#764ba2'; ctx.lineWidth=0.5; ctx.globalAlpha=0.3;
      ctx.beginPath(); ctx.moveTo(120,95); ctx.lineTo(w-120,95); ctx.stroke(); ctx.globalAlpha=1;
      // Subtitle
      ctx.font = '13px Arial'; ctx.fillStyle = '#888';
      ctx.fillText('This is to certify that', w/2, 160);
      // Name line
      ctx.strokeStyle='#764ba2'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(140,255); ctx.lineTo(w-140,255); ctx.stroke();
      // Bottom bar
      ctx.fillStyle = sg; ctx.fillRect(35,h-38,w-70,13);
      ctx.textAlign = 'start';
    }
  },
  {
    id: 'elegant', name: 'Elegant Gold',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#faf6ed'; ctx.fillRect(0,0,w,h);
      // Gold ornate borders
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=5; ctx.strokeRect(10,10,w-20,h-20);
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1.5; ctx.strokeRect(20,20,w-40,h-40);
      // Decorative double lines at corners
      const d=35;
      [[24,24,1,1],[w-24,24,-1,1],[24,h-24,1,-1],[w-24,h-24,-1,-1]].forEach(([cx,cy,dx,dy])=>{
        ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1.5; ctx.beginPath();
        ctx.moveTo(cx,cy+dy*d); ctx.lineTo(cx,cy); ctx.lineTo(cx+dx*d,cy); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx+dx*4,cy+dy*(d-4)); ctx.lineTo(cx+dx*4,cy+dy*4); ctx.lineTo(cx+dx*(d-4),cy+dy*4); ctx.stroke();
      });
      // Header
      ctx.font = 'italic 22px Georgia'; ctx.fillStyle = '#8B6914'; ctx.textAlign = 'center';
      ctx.fillText('~ Certificate of Excellence ~', w/2, 82);
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(110,98); ctx.lineTo(w-110,98); ctx.stroke();
      // Subtitle
      ctx.font = '13px Georgia'; ctx.fillStyle = '#999';
      ctx.fillText('Awarded with honor to', w/2, 165);
      // Name line
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(120,255); ctx.lineTo(w-120,255); ctx.stroke();
      // Seal circle
      ctx.strokeStyle='#c9a84c'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(w/2, h-80, 28, 0, Math.PI*2); ctx.stroke();
      ctx.font='bold 10px Georgia'; ctx.fillStyle='#c9a84c'; ctx.fillText('SEAL', w/2, h-76);
      ctx.textAlign = 'start';
    }
  },
  {
    id: 'tech', name: 'Tech Dark',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#0d1117'; ctx.fillRect(0,0,w,h);
      // Grid
      ctx.strokeStyle='rgba(0,255,200,0.04)'; ctx.lineWidth=0.5;
      for(let i=0;i<w;i+=25){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.stroke();}
      for(let i=0;i<h;i+=25){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke();}
      // Cyan border
      ctx.strokeStyle='#00ffc8'; ctx.lineWidth=2; ctx.strokeRect(18,18,w-36,h-36);
      // Corner brackets
      const bk=38;
      [[14,14,1,1],[w-14,14,-1,1],[14,h-14,1,-1],[w-14,h-14,-1,-1]].forEach(([cx,cy,dx,dy])=>{
        ctx.strokeStyle='#00ffc8'; ctx.lineWidth=3; ctx.beginPath();
        ctx.moveTo(cx,cy+dy*bk); ctx.lineTo(cx,cy); ctx.lineTo(cx+dx*bk,cy); ctx.stroke();
      });
      // Header
      ctx.font='bold 22px Courier New'; ctx.fillStyle='#00ffc8'; ctx.textAlign='center';
      ctx.fillText('CERTIFICATE OF COMPLETION', w/2, 72);
      ctx.strokeStyle='#00ffc8'; ctx.lineWidth=0.5; ctx.beginPath(); ctx.moveTo(90,85); ctx.lineTo(w-90,85); ctx.stroke();
      // Subtitle
      ctx.font='12px Courier New'; ctx.fillStyle='rgba(0,255,200,0.5)';
      ctx.fillText('> RECIPIENT:', w/2, 160);
      // Name line
      ctx.strokeStyle='#00ffc8'; ctx.lineWidth=1; ctx.globalAlpha=0.4;
      ctx.beginPath(); ctx.moveTo(130,255); ctx.lineTo(w-130,255); ctx.stroke(); ctx.globalAlpha=1;
      // Data lines
      ctx.font='10px Courier New'; ctx.fillStyle='rgba(0,255,200,0.2)';
      ctx.fillText('// authenticated · verified · secure', w/2, h-50);
      ctx.textAlign='start';
    }
  },
  {
    id: 'minimal', name: 'Minimal Clean',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,w,h);
      // Single thin border
      ctx.strokeStyle='#ddd'; ctx.lineWidth=1; ctx.strokeRect(28,28,w-56,h-56);
      // Top accent
      ctx.fillStyle='#333'; ctx.fillRect(w/2-35,28,70,3);
      // Header
      ctx.font='300 20px Arial'; ctx.fillStyle='#333'; ctx.textAlign='center';
      ctx.fillText('CERTIFICATE', w/2, 74);
      // Sub line
      ctx.fillStyle='#e0e0e0'; ctx.fillRect(w/2-70,84,140,1);
      // Subtitle
      ctx.font='12px Arial'; ctx.fillStyle='#aaa';
      ctx.fillText('Presented to', w/2, 162);
      // Name line
      ctx.strokeStyle='#333'; ctx.lineWidth=0.8; ctx.beginPath(); ctx.moveTo(150,255); ctx.lineTo(w-150,255); ctx.stroke();
      // Bottom accent
      ctx.fillStyle='#333'; ctx.fillRect(w/2-35,h-31,70,3);
      // Signature lines
      ctx.strokeStyle='#ccc'; ctx.lineWidth=0.5;
      ctx.beginPath(); ctx.moveTo(80,h-75); ctx.lineTo(240,h-75); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w-240,h-75); ctx.lineTo(w-80,h-75); ctx.stroke();
      ctx.font='10px Arial'; ctx.fillStyle='#bbb';
      ctx.fillText('Authorized Signature', 160, h-62);
      ctx.fillText('Date', w-175, h-62);
      ctx.textAlign='start';
    }
  }
];

// ══════════════════════════════════════════
// COMPONENT
// ══════════════════════════════════════════
function Dashboard() {
  const navigate = useNavigate();
  const { theme, themeKey, setThemeKey, THEMES } = useTheme();
  const isDark = themeKey !== 'light';

  // --- AUTH CHECK ---
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) navigate('/login');
  }, [navigate]);

  // --- AXIOS INSTANCE WITH AUTH ---
  const api = useMemo(() => {
    const instance = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true,
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    instance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
          localStorage.removeItem('token');
          navigate('/login');
        }
        return Promise.reject(error);
      }
    );
    return instance;
  }, [navigate]);

  // ── GLOBAL STATE ──
  const [activeTab, setActiveTab] = useState(TABS.WORKSPACE);
  const [stats, setStats] = useState({ templateCount: 0, certCount: 0, emailCount: 0 });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── WORKSPACE STATE ──
  const [sendEmails, setSendEmails] = useState(false);
  const [excelFile, setExcelFile] = useState(null);
  const [savedTemplateId, setSavedTemplateId] = useState(null);
  const [image, setImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [templateName, setTemplateName] = useState("");
  const [namePos, setNamePos] = useState({ x: 300, y: 240 });
  const [qrPos, setQrPos] = useState({ x: 50, y: 50 });
  const [status, setStatus] = useState("");
  const fileInputRef = useRef(null);
  const [qrImage] = useImage(QR_PLACEHOLDER);

  // ── TEXT STYLE STATE ──
  const [nameFontSize, setNameFontSize] = useState(35);
  const [nameFontFamily, setNameFontFamily] = useState('Arial');
  const [nameFontColor, setNameFontColor] = useState('#000000');
  const [nameFontWeight, setNameFontWeight] = useState('bold');
  const [qrSize, setQrSize] = useState(80);
  const [nameBoxWidth, setNameBoxWidth] = useState(350);
  const nameBoxRef = useRef(null);
  const nameTransformerRef = useRef(null);
  const [nameBoxSelected, setNameBoxSelected] = useState(false);

  // ── CERTIFICATE DETAILS STATE ──
  const [showDate, setShowDate] = useState(true);
  const [datePos, setDatePos] = useState({ x: 80, y: 420 });
  const [dateFontSize, setDateFontSize] = useState(14);
  const [showCertId, setShowCertId] = useState(true);
  const [certIdPos, setCertIdPos] = useState({ x: 280, y: 470 });
  const [certIdFontSize, setCertIdFontSize] = useState(10);

  // ── ISSUER & SIGNATURE STATE ──
  const [showIssuer, setShowIssuer] = useState(false);
  const [issuerName, setIssuerName] = useState('');
  const [issuerPosition, setIssuerPosition] = useState('');
  const [issuerPos, setIssuerPos] = useState({ x: 480, y: 430 });
  const [issuerFontSize, setIssuerFontSize] = useState(14);
  const [issuerTextAlign, setIssuerTextAlign] = useState('left');
  const [showSignature, setShowSignature] = useState(false);
  const [signatureDataURL, setSignatureDataURL] = useState(null);
  const [signaturePos, setSignaturePos] = useState({ x: 490, y: 360 });
  const [signatureSize, setSignatureSize] = useState({ w: 120, h: 50 });
  const [signatureMode, setSignatureMode] = useState('draw');
  const sigCanvasRef = useRef(null);
  const [isDrawingSig, setIsDrawingSig] = useState(false);
  const sigFileRef = useRef(null);

  // ── TOPICS STATE ──
  const [showTopics, setShowTopics] = useState(false);
  const [topicsText, setTopicsText] = useState('');
  const [topicsPos, setTopicsPos] = useState({ x: 200, y: 300 });
  const [topicsFontSize, setTopicsFontSize] = useState(12);

  // ── CUSTOM TEXTS STATE ──
  // Each item: { id, text, x, y, fontSize, fontFamily, fontWeight, color, align }
  const [customTexts, setCustomTexts] = useState([]);
  let customTextIdCounter = useRef(1);

  // Attach Transformer to name box when selected
  useEffect(() => {
    if (nameBoxSelected && nameTransformerRef.current && nameBoxRef.current) {
      nameTransformerRef.current.nodes([nameBoxRef.current]);
      nameTransformerRef.current.getLayer().batchDraw();
    }
  }, [nameBoxSelected]);

  const addCustomText = () => {
    const newItem = {
      id: Date.now() + customTextIdCounter.current++,
      text: 'Custom Text', x: 200, y: 250, fontSize: 16,
      fontFamily: 'Arial', fontWeight: 'normal', color: '#000000', align: 'left',
    };
    setCustomTexts(prev => [...prev, newItem]);
  };
  const updateCustomText = (id, field, value) => {
    setCustomTexts(prev => prev.map(ct => ct.id === id ? { ...ct, [field]: value } : ct));
  };
  const removeCustomText = (id) => {
    setCustomTexts(prev => prev.filter(ct => ct.id !== id));
  };

  // ── SIGNATURE KONVA IMAGE ──
  const [sigKonvaImage, setSigKonvaImage] = useState(null);

  // ── DEFAULT TEMPLATE THUMBNAILS ──
  const [defaultThumbnails, setDefaultThumbnails] = useState([]);

  // ── TEMPLATES STATE ──
  const [templates, setTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // ── HISTORY STATE ──
  const [certificates, setCertificates] = useState([]);
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // ── Generate default template thumbnails on mount ──
  useEffect(() => {
    const thumbs = DEFAULT_CERT_TEMPLATES.map(tpl => {
      const c = document.createElement('canvas'); c.width = 700; c.height = 500;
      tpl.draw(c.getContext('2d'), 700, 500);
      return { ...tpl, thumbnail: c.toDataURL('image/png') };
    });
    setDefaultThumbnails(thumbs);
  }, []);

  // ── Load signature into Konva-compatible image ──
  useEffect(() => {
    if (signatureDataURL) {
      const img = new window.Image();
      img.src = signatureDataURL;
      img.onload = () => setSigKonvaImage(img);
    } else {
      setSigKonvaImage(null);
    }
  }, [signatureDataURL]);

  // ── Signature pad drawing helpers ──
  const sigStartDraw = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    ctx.beginPath();
    ctx.moveTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    setIsDrawingSig(true);
  };
  const sigDraw = (e) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    ctx.lineTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  const sigStopDraw = () => {
    if (!isDrawingSig) return;
    setIsDrawingSig(false);
    const canvas = sigCanvasRef.current;
    if (canvas) setSignatureDataURL(canvas.toDataURL('image/png'));
  };
  const sigClear = () => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDataURL(null);
  };
  const sigUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setSignatureDataURL(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // ── Fetch Stats ──
  const fetchStats = useCallback(async () => {
    try { const res = await api.get('/api/stats'); setStats(res.data); }
    catch (err) { console.error("Stats fetch error:", err); }
  }, [api]);

  // ── Fetch Templates ──
  const fetchTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    try { const res = await api.get('/api/templates'); setTemplates(res.data); }
    catch (err) { console.error("Template fetch error:", err); }
    setLoadingTemplates(false);
  }, [api]);

  // ── Fetch Certificates ──
  const fetchCertificates = useCallback(async (templateId) => {
    setLoadingCerts(true);
    try {
      const url = templateId ? `/api/certificates?templateId=${templateId}` : '/api/certificates';
      const res = await api.get(url); setCertificates(res.data);
    } catch (err) { console.error("Certificate fetch error:", err); }
    setLoadingCerts(false);
  }, [api]);

  // ── Load data on tab switch ──
  useEffect(() => {
    fetchStats();
    if (activeTab === TABS.TEMPLATES) fetchTemplates();
    if (activeTab === TABS.HISTORY) fetchCertificates(historyFilter);
  }, [activeTab, fetchStats, fetchTemplates, fetchCertificates, historyFilter]);

  // ── LOGOUT ──
  const handleLogout = async () => {
    if (confirm("Are you sure you want to sign out?")) {
      try { await api.post('/api/logout'); } catch {}
      localStorage.removeItem('token'); navigate('/login');
    }
  };

  // ── IMAGE UPLOAD ──
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        const img = new window.Image();
        img.src = reader.result;
        img.onload = () => setImage(img);
      };
      reader.readAsDataURL(file);
    }
  };

  // ── LOAD DEFAULT TEMPLATE ──
  const loadDefaultTemplate = (tpl) => {
    const c = document.createElement('canvas'); c.width = 700; c.height = 500;
    tpl.draw(c.getContext('2d'), 700, 500);
    c.toBlob((blob) => {
      const file = new File([blob], `${tpl.id}-template.png`, { type: 'image/png' });
      setSelectedFile(file);
      const img = new window.Image();
      img.src = c.toDataURL();
      img.onload = () => setImage(img);
    });
    setStatus(`Loaded preset: ${tpl.name}`);
  };

  // ── SAVE DESIGN ──
  const handleSaveDesign = async () => {
    if (!selectedFile) { setStatus("❌ Please upload a background or pick a preset first."); return; }
    if (!templateName) { setStatus("⚠️ Please enter an Event Name."); return; }

    setStatus("⏳ Saving template...");
    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('templateName', templateName);
    formData.append('name_x', Math.round(namePos.x));
    formData.append('name_y', Math.round(namePos.y));
    formData.append('qr_x', Math.round(qrPos.x));
    formData.append('qr_y', Math.round(qrPos.y));
    formData.append('style_config', JSON.stringify({
      fontSize: nameFontSize,
      fontFamily: nameFontFamily,
      fontColor: nameFontColor,
      fontWeight: nameFontWeight,
      qrSize: qrSize,
      nameBoxWidth: Math.round(nameBoxWidth),
      showDate, datePos: { x: Math.round(datePos.x), y: Math.round(datePos.y) }, dateFontSize,
      showCertId, certIdPos: { x: Math.round(certIdPos.x), y: Math.round(certIdPos.y) }, certIdFontSize,
      showIssuer, issuerName, issuerPosition,
      issuerPos: { x: Math.round(issuerPos.x), y: Math.round(issuerPos.y) }, issuerFontSize, issuerTextAlign,
      showSignature, signatureDataURL,
      signaturePos: { x: Math.round(signaturePos.x), y: Math.round(signaturePos.y) },
      signatureSize,
      showTopics, topicsText,
      topicsPos: { x: Math.round(topicsPos.x), y: Math.round(topicsPos.y) }, topicsFontSize,
      customTexts: customTexts.map(ct => ({ ...ct, x: Math.round(ct.x), y: Math.round(ct.y) })),
    }));

    try {
      const res = await api.post('/api/save-template', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.templateId) {
        setStatus(`✅ Template saved (ID: ${res.data.templateId})`);
        setSavedTemplateId(res.data.templateId);
        fetchStats();
      }
    } catch (err) {
      setStatus("❌ Error saving template: " + (err.response?.data?.error || "Is backend running?"));
    }
  };

  // ── GENERATE BULK ──
  const handleGenerate = async () => {
    if (!savedTemplateId) return alert("Please save a design first!");
    if (!excelFile) return alert("Please upload an Excel file!");
    setStatus("⏳ Generating (and emailing if selected)...");
    const formData = new FormData();
    formData.append('templateId', savedTemplateId);
    formData.append('excel', excelFile);
    formData.append('sendEmails', sendEmails);
    try {
      const res = await api.post('/api/generate-bulk', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setStatus(res.data.message); alert(res.data.message); fetchStats();
    } catch (err) {
      console.error(err);
      setStatus("❌ Generation Error: " + (err.response?.data?.error || err.message));
    }
  };

  // ── DELETE TEMPLATE ──
  const handleDeleteTemplate = async (id) => {
    if (!confirm("Delete this template and all its certificates?")) return;
    try { await api.delete(`/api/templates/${id}`); fetchTemplates(); fetchStats(); }
    catch (err) { alert("Delete failed: " + (err.response?.data?.error || err.message)); }
  };

  // ── REUSE TEMPLATE ──
  const handleReuseTemplate = async (tpl) => {
    setSavedTemplateId(tpl.id);
    setTemplateName(tpl.name);
    setNamePos({ x: Number(tpl.name_x), y: Number(tpl.name_y) });
    setQrPos({ x: Number(tpl.qr_x), y: Number(tpl.qr_y) });
    // Load style config
    const style = tpl.style_config ? JSON.parse(tpl.style_config) : {};
    setNameFontSize(style.fontSize || 35);
    setNameFontFamily(style.fontFamily || 'Arial');
    setNameFontColor(style.fontColor || '#000000');
    setNameFontWeight(style.fontWeight || 'bold');
    setQrSize(style.qrSize || 80);
    setNameBoxWidth(style.nameBoxWidth || 350);
    // Restore certificate detail fields
    setShowDate(style.showDate !== undefined ? style.showDate : true);
    setDatePos(style.datePos || { x: 80, y: 420 });
    setDateFontSize(style.dateFontSize || 14);
    setShowCertId(style.showCertId !== undefined ? style.showCertId : true);
    setCertIdPos(style.certIdPos || { x: 280, y: 470 });
    setCertIdFontSize(style.certIdFontSize || 10);
    setShowIssuer(style.showIssuer || false);
    setIssuerName(style.issuerName || '');
    setIssuerPosition(style.issuerPosition || '');
    setIssuerPos(style.issuerPos || { x: 480, y: 430 });
    setIssuerFontSize(style.issuerFontSize || 14);
    setIssuerTextAlign(style.issuerTextAlign || 'left');
    setShowSignature(style.showSignature || false);
    setSignatureDataURL(style.signatureDataURL || null);
    setSignaturePos(style.signaturePos || { x: 490, y: 360 });
    setSignatureSize(style.signatureSize || { w: 120, h: 50 });
    setShowTopics(style.showTopics || false);
    setTopicsText(style.topicsText || '');
    setTopicsPos(style.topicsPos || { x: 200, y: 300 });
    setTopicsFontSize(style.topicsFontSize || 12);
    setCustomTexts(style.customTexts || []);
    // Load bg image for preview
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = `${API_BASE_URL}${tpl.image_path}`;
    img.onload = () => setImage(img);
    // Fetch image as File so user can re-save if needed
    try {
      const response = await fetch(`${API_BASE_URL}${tpl.image_path}`);
      const blob = await response.blob();
      setSelectedFile(new File([blob], 'template-bg.png', { type: blob.type }));
    } catch { /* ignore */ }
    setStatus(`✅ Loaded "${tpl.name}" (ID: ${tpl.id}) — ready for production.`);
    setActiveTab(TABS.WORKSPACE);
  };

  // ── DOWNLOAD CERT ──
  const handleDownloadCert = async (uuid) => {
    try {
      const res = await api.get(`/api/certificates/${uuid}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a'); link.href = url;
      link.setAttribute('download', `${uuid}.png`);
      document.body.appendChild(link); link.click(); link.remove();
    } catch { alert("Download failed. File may not exist."); }
  };

  // ── RESET WORKSPACE ──
  const handleReset = () => {
    setImage(null); setSelectedFile(null); setTemplateName('');
    setSavedTemplateId(null); setExcelFile(null); setSendEmails(false);
    setNamePos({ x: 300, y: 240 }); setQrPos({ x: 50, y: 50 }); setStatus('');
    setNameFontSize(35); setNameFontFamily('Arial'); setNameFontColor('#000000');
    setNameFontWeight('bold'); setQrSize(80); setNameBoxWidth(350);
    setShowDate(true); setDatePos({ x: 80, y: 420 }); setDateFontSize(14);
    setShowCertId(true); setCertIdPos({ x: 280, y: 470 }); setCertIdFontSize(10);
    setShowIssuer(false); setIssuerName(''); setIssuerPosition('');
    setIssuerPos({ x: 480, y: 430 }); setIssuerFontSize(14); setIssuerTextAlign('left');
    setShowSignature(false); setSignatureDataURL(null);
    setSignaturePos({ x: 490, y: 360 }); setSignatureSize({ w: 120, h: 50 });
    setShowTopics(false); setTopicsText(''); setTopicsPos({ x: 200, y: 300 }); setTopicsFontSize(12);
    setCustomTexts([]);
    if (sigCanvasRef.current) {
      const sctx = sigCanvasRef.current.getContext('2d');
      sctx.clearRect(0, 0, sigCanvasRef.current.width, sigCanvasRef.current.height);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── Filtered history ──
  const filteredCerts = certificates.filter(c =>
    c.recipient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.uuid?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.event_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ══════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════
  const t = theme; // shorthand
  return (
    <>
      <style>{`
        .dash-wrap { height: 100vh; display: flex; background: ${t.bg}; overflow: hidden; }
        .dash-wrap::before {
          content: ''; position: fixed; top: -50%; left: -50%; width: 200%; height: 200%; z-index: 0; pointer-events: none;
          background: ${isDark ? `radial-gradient(circle at 30% 50%, rgba(99,102,241,0.06) 0%, transparent 50%),
                      radial-gradient(circle at 70% 80%, rgba(168,85,247,0.04) 0%, transparent 50%)` : 'none'};
          animation: ${isDark ? 'bg-drift 25s linear infinite' : 'none'};
        }
        @keyframes bg-drift { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        .dash-sidebar {
          width: 260px; height: 100vh; flex-shrink: 0; z-index: 2;
          background: ${t.sidebarBg}; border-right: 1px solid ${t.sidebarBorder};
          backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
          padding: 1.5rem; display: flex; flex-direction: column; overflow: hidden;
        }
        .dash-main { flex: 1; z-index: 1; padding: 1.5rem; overflow: hidden; height: 100vh; display: flex; flex-direction: column; position: relative; }
        .dash-card {
          background: ${t.cardBg}; border: 1px solid ${t.cardBorder}; border-radius: 16px;
          backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
          box-shadow: 0 4px 20px rgba(0,0,0,${isDark ? '0.2' : '0.06'});
        }
        .dash-card-header {
          background: ${t.cardHeaderBg}; border-bottom: 1px solid ${t.cardBorder};
          padding: .6rem 1rem; font-weight: 700; font-size: .85rem; color: ${t.text};
          border-radius: 16px 16px 0 0;
        }
        .dash-card-body { padding: .75rem 1rem; }
        .dash-label { color: ${t.textMuted}; font-size: .8rem; margin-bottom: .25rem; }
        .dash-input {
          background: ${t.inputBg}; border: 1px solid ${t.inputBorder}; color: ${t.inputText};
          border-radius: 10px; padding: .45rem .7rem; font-size: .88rem; width: 100%; outline: none;
          transition: all .2s;
        }
        .dash-input:focus { border-color: ${t.accent}80; box-shadow: 0 0 0 3px ${t.accent}20; }
        .dash-input::placeholder { color: ${t.inputPlaceholder}; }
        .dash-select {
          background: ${t.inputBg}; border: 1px solid ${t.inputBorder}; color: ${t.inputText};
          border-radius: 10px; padding: .45rem .7rem; font-size: .88rem; width: 100%; outline: none;
        }
        .dash-btn {
          border-radius: 10px; padding: .4rem .9rem; font-size: .82rem; font-weight: 600;
          border: 1px solid ${t.cardBorder}; background: ${t.cardBg}; color: ${t.text};
          cursor: pointer; transition: all .2s;
        }
        .dash-btn:hover { background: ${t.hoverBg}; }
        .dash-btn.accent { background: ${t.accentGradient}; color: #fff; border: none; }
        .dash-btn.accent:hover { opacity: .9; transform: translateY(-1px); }
        .dash-btn.success { background: ${t.successBg}; color: ${t.successText}; border-color: ${t.successText}30; }
        .dash-btn.danger { background: ${t.dangerBg}; color: ${t.dangerText}; border-color: ${t.dangerText}30; }
        .dash-badge {
          background: ${t.badgeBg}; color: ${t.badgeText}; border: 1px solid ${t.cardBorder};
          border-radius: 8px; padding: .15rem .55rem; font-size: .75rem; display: inline-block;
        }
        .sidebar-btn {
          width: 100%; text-align: left; border: none; border-radius: 10px; padding: .55rem .9rem;
          font-size: .9rem; cursor: pointer; transition: all .15s; color: ${t.textMuted};
          background: transparent; display: flex; align-items: center; gap: .5rem; margin-bottom: .25rem;
        }
        .sidebar-btn:hover { background: ${t.hoverBg}; color: ${t.text}; }
        .sidebar-btn.active { background: ${t.accent}25; color: ${t.accent}; font-weight: 600; }
        .theme-pill {
          background: ${t.cardBg}; border: 1px solid ${t.cardBorder}; border-radius: 10px;
          color: ${t.text}; padding: .35rem .7rem; font-size: .78rem; cursor: pointer;
          transition: all .2s; display: flex; align-items: center; gap: .3rem;
        }
        .theme-pill:hover { background: ${t.hoverBg}; }
        .stat-card {
          background: ${t.cardBg}; border: 1px solid ${t.cardBorder}; border-radius: 14px;
          backdrop-filter: blur(16px); padding: 1rem 1.25rem; display: flex; align-items: center; gap: .75rem;
        }
        .stat-icon {
          width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center;
          justify-content: center; font-size: 1.25rem;
        }
        .dash-table {
          width: 100%; border-collapse: separate; border-spacing: 0;
        }
        .dash-table th {
          background: ${t.tableHeaderBg}; color: ${t.textMuted}; font-size: .78rem; font-weight: 600;
          text-transform: uppercase; letter-spacing: .5px; padding: .7rem 1rem; border-bottom: 1px solid ${t.cardBorder};
        }
        .dash-table td {
          padding: .65rem 1rem; border-bottom: 1px solid ${t.cardBorder}; color: ${t.text}; font-size: .88rem;
        }
        .dash-table tr:hover td { background: ${t.tableHover}; }
        .dash-table tr:last-child td { border-bottom: none; }
        .form-range::-webkit-slider-thumb { background: ${t.accent}; }
        .form-check-input:checked { background-color: ${t.accent}; border-color: ${t.accent}; }

        /* ── Mobile toggle button ── */
        .mobile-menu-btn {
          display: none; position: fixed; top: .75rem; left: .75rem; z-index: 999;
          width: 40px; height: 40px; border-radius: 10px; border: 1px solid ${t.cardBorder};
          background: ${t.sidebarBg}; backdrop-filter: blur(16px); color: ${t.text}; font-size: 1.2rem;
          cursor: pointer; align-items: center; justify-content: center;
          box-shadow: 0 4px 16px rgba(0,0,0,.2);
        }
        .mobile-overlay {
          display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(0,0,0,.5); z-index: 9;
        }

        /* ── Canvas responsive wrapper ── */
        .canvas-scroll-wrapper {
          display: flex; justify-content: center; align-items: center;
          flex: 1; overflow: auto; padding: 1rem; background: ${t.bg};
        }

        @media (max-width: 991px) {
          .mobile-menu-btn { display: flex; }
          .mobile-overlay.open { display: block; }
          .dash-wrap { height: auto; min-height: 100vh; overflow: auto; flex-direction: column; }
          .dash-sidebar {
            position: fixed; top: 0; left: -280px; width: 260px; height: 100vh;
            z-index: 10; transition: left .3s ease;
          }
          .dash-sidebar.open { left: 0; }
          .dash-main { padding: 1rem .75rem; padding-top: 3.5rem; height: auto; overflow: visible; }
          .stat-grid-responsive { grid-template-columns: 1fr !important; }
          .workspace-layout { flex-direction: column !important; }
          .workspace-layout > .col-lg-4,
          .workspace-layout > .col-xl-3 {
            height: auto !important; overflow: visible !important; max-height: none !important;
          }
          .workspace-layout > .col-lg-8,
          .workspace-layout > .col-xl-9 {
            height: auto !important; overflow: visible !important;
            min-height: 400px;
          }
          .canvas-scroll-wrapper { overflow: auto; -webkit-overflow-scrolling: touch; }
          .canvas-scroll-wrapper > div { min-width: 700px; }
          .workspace-header-row { flex-direction: column; align-items: flex-start !important; gap: .5rem; }
          .history-header-row { flex-direction: column; align-items: flex-start !important; gap: .5rem; }
          .history-header-row .dash-input { width: 100% !important; }
        }

        @media (max-width: 576px) {
          .dash-main { padding: .5rem; padding-top: 3.25rem; }
          .stat-card { padding: .65rem .75rem; }
          .stat-icon { width: 36px; height: 36px; font-size: 1rem; }
          .dash-card-header { padding: .5rem .75rem; font-size: .8rem; }
          .dash-card-body { padding: .5rem .75rem; }
          .template-grid-card { height: auto !important; }
          .template-grid-card img { height: 140px !important; }
        }
      `}</style>

      <div className="dash-wrap">

      {/* ── MOBILE MENU BUTTON ── */}
      <button className="mobile-menu-btn" onClick={() => setSidebarOpen(o => !o)}>
        {sidebarOpen ? '✕' : '☰'}
      </button>

      {/* ── MOBILE OVERLAY ── */}
      <div className={`mobile-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* ── SIDEBAR ── */}
      <div className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <h4 style={{ color: t.accent, fontWeight: 800, marginBottom: '.15rem', fontSize: '1.25rem' }}>CertifyHub</h4>
        <small style={{ color: t.textMuted, marginBottom: '1.5rem', display: 'block' }}>Certificate Management</small>
        <div style={{ flex: 1 }}>
          {[
            { tab: TABS.WORKSPACE, icon: '🖥️', label: 'Workspace' },
            { tab: TABS.TEMPLATES, icon: '📂', label: 'Templates', badge: stats.templateCount },
            { tab: TABS.HISTORY,   icon: '📜', label: 'History',   badge: stats.certCount },
          ].map(({ tab, icon, label, badge }) => (
            <button key={tab} onClick={() => { setActiveTab(tab); setSidebarOpen(false); }}
              className={`sidebar-btn ${activeTab === tab ? 'active' : ''}`}>
              {icon} {label} {badge !== undefined && <span className="dash-badge" style={{ marginLeft: 'auto' }}>{badge}</span>}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '.5rem', marginBottom: '.75rem', flexWrap: 'wrap' }}>
          {Object.values(THEMES).map(th => (
            <button key={th.key} className="theme-pill" onClick={() => setThemeKey(th.key)}
              style={{ borderColor: themeKey === th.key ? t.accent : t.cardBorder, fontWeight: themeKey === th.key ? 700 : 400 }}>
              {th.key === 'dark' ? '🌙' : th.key === 'light' ? '☀️' : '🔮'} {th.label}
            </button>
          ))}
        </div>
        <button onClick={handleLogout} className="dash-btn danger" style={{ width: '100%' }}>🚪 Sign Out</button>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="dash-main">

        {/* ── STATS BAR ── */}
        <div className="stat-grid-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem', flexShrink: 0 }}>
          {[
            { icon: '📄', label: 'Templates', value: stats.templateCount, color: t.accent },
            { icon: '🏆', label: 'Certificates Issued', value: stats.certCount, color: t.successText },
            { icon: '📧', label: 'Emails Recorded', value: stats.emailCount, color: '#38bdf8' },
          ].map(({ icon, label, value, color }) => (
            <div key={label} className="stat-card">
              <div className="stat-icon" style={{ background: `${color}18` }}>
                <span>{icon}</span>
              </div>
              <div>
                <div style={{ color: t.textMuted, fontSize: '.8rem' }}>{label}</div>
                <div style={{ color: t.text, fontWeight: 700, fontSize: '1.25rem' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ════════════════════════════════════════════ */}
        {/* TAB: WORKSPACE                              */}
        {/* ════════════════════════════════════════════ */}
        {activeTab === TABS.WORKSPACE && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Header + Status */}
            <div className="workspace-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.75rem', flexShrink: 0 }}>
              <div>
                <h4 style={{ color: t.text, fontWeight: 700, marginBottom: '.15rem' }}>Workspace</h4>
                <small style={{ color: t.textMuted }}>Design your certificate, customize text and QR, then generate.</small>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                {status && (
                  <div style={{
                    background: status.includes('✅') ? t.successBg : status.includes('❌') ? t.dangerBg : t.warningBg,
                    color: status.includes('✅') ? t.successText : status.includes('❌') ? t.dangerText : t.warningText,
                    padding: '.35rem .8rem', borderRadius: 10, fontSize: '.82rem', fontWeight: 600
                  }}>
                    {status}
                  </div>
                )}
                <button className="dash-btn" onClick={handleReset}>🔄 Reset</button>
              </div>
            </div>

            <div className="row g-3 workspace-layout" style={{ flex: 1, overflow: 'hidden' }}>
              {/* ── LEFT PANEL ── */}
              <div className="col-lg-4 col-xl-3" style={{ height: '100%', overflowY: 'auto', overflowX: 'hidden', paddingBottom: '1rem' }}>

                {/* 1. Background Setup */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">🎨 1. Background</div>
                  <div className="dash-card-body">
                    <div style={{ marginBottom: '.5rem' }}>
                      <div className="dash-label">Event Name</div>
                      <input type="text" className="dash-input" placeholder="Ex: Web Dev Batch 2026"
                        value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
                    </div>
                    <div style={{ marginBottom: '.5rem' }}>
                      <div className="dash-label">Upload Custom</div>
                      <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImageUpload} />
                      <button className="dash-btn" style={{ width: '100%', textAlign: 'left' }} onClick={() => fileInputRef.current.click()}>
                        {selectedFile ? `📂 ${selectedFile.name.substring(0,22)}` : "📤 Upload Image"}
                      </button>
                    </div>
                    <div className="dash-label">Or pick a preset</div>
                    <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                      {defaultThumbnails.map(tpl => (
                        <div key={tpl.id} onClick={() => loadDefaultTemplate(tpl)}
                          style={{ width: 68, height: 48, borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                            border: `2px solid ${t.cardBorder}`, transition: 'all .15s' }}
                          onMouseOver={(e) => e.currentTarget.style.borderColor = t.accent}
                          onMouseOut={(e) => e.currentTarget.style.borderColor = t.cardBorder}
                          title={tpl.name}>
                          <img src={tpl.thumbnail} alt={tpl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Text Styling */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">✏️ 2. Text Style</div>
                  <div className="dash-card-body">
                    <div style={{ marginBottom: '.5rem' }}>
                      <div className="dash-label">Font Family</div>
                      <select className="dash-select" value={nameFontFamily}
                        onChange={(e) => setNameFontFamily(e.target.value)}>
                        {FONT_OPTIONS.map(f => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '.75rem', marginBottom: '.5rem' }}>
                      <div style={{ flex: 1 }}>
                        <div className="dash-label">Size: {nameFontSize}px</div>
                        <input type="range" className="form-range" min="12" max="72" value={nameFontSize}
                          onChange={(e) => setNameFontSize(Number(e.target.value))} />
                      </div>
                      <div>
                        <div className="dash-label">Color</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                          <input type="color" value={nameFontColor} onChange={(e) => setNameFontColor(e.target.value)}
                            style={{ width: 30, height: 30, padding: 0, border: `1px solid ${t.cardBorder}`, borderRadius: 6, cursor: 'pointer' }} />
                          <span style={{ color: t.textMuted, fontSize: '.75rem', fontFamily: 'monospace' }}>{nameFontColor}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="dash-label">Weight</div>
                      <div style={{ display: 'flex', gap: '.25rem' }}>
                        {['normal','bold','italic','bold italic'].map(w => (
                          <button key={w} type="button" className="dash-btn" onClick={() => setNameFontWeight(w)}
                            style={{
                              flex: 1, textAlign: 'center', fontSize: '.72rem',
                              fontStyle: w.includes('italic') ? 'italic' : 'normal',
                              fontWeight: w.includes('bold') ? 'bold' : 'normal',
                              background: nameFontWeight === w ? t.accent : t.cardBg,
                              color: nameFontWeight === w ? '#fff' : t.text,
                              borderColor: nameFontWeight === w ? t.accent : t.cardBorder,
                            }}>
                            {w === 'normal' ? 'Regular' : w === 'bold' ? 'Bold' : w === 'italic' ? 'Italic' : 'B+I'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. QR Settings */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">📱 3. QR Code</div>
                  <div className="dash-card-body">
                    <div className="dash-label">QR Size: {qrSize}px</div>
                    <input type="range" className="form-range" min="40" max="160" value={qrSize}
                      onChange={(e) => setQrSize(Number(e.target.value))} />
                  </div>
                </div>

                {/* 4. Certificate Details */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">📋 4. Certificate Details</div>
                  <div className="dash-card-body">
                    <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                      <input className="form-check-input" type="checkbox" id="showDate" checked={showDate} onChange={(e) => setShowDate(e.target.checked)} />
                      <label className="form-check-label" htmlFor="showDate" style={{ color: t.text, fontSize: '.85rem' }}>Show Date Issued</label>
                    </div>
                    {showDate && (
                      <div style={{ marginBottom: '.5rem' }}>
                        <div className="dash-label">Date Font Size: {dateFontSize}px</div>
                        <input type="range" className="form-range" min="8" max="24" value={dateFontSize} onChange={(e) => setDateFontSize(Number(e.target.value))} />
                      </div>
                    )}
                    <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                      <input className="form-check-input" type="checkbox" id="showCertId" checked={showCertId} onChange={(e) => setShowCertId(e.target.checked)} />
                      <label className="form-check-label" htmlFor="showCertId" style={{ color: t.text, fontSize: '.85rem' }}>Show Certificate ID</label>
                    </div>
                    {showCertId && (
                      <div>
                        <div className="dash-label">ID Font Size: {certIdFontSize}px</div>
                        <input type="range" className="form-range" min="6" max="18" value={certIdFontSize} onChange={(e) => setCertIdFontSize(Number(e.target.value))} />
                      </div>
                    )}
                  </div>
                </div>

                {/* 5. Issuer & Signature */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">✍️ 5. Issuer & Signature</div>
                  <div className="dash-card-body">
                    <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                      <input className="form-check-input" type="checkbox" id="showIssuer" checked={showIssuer} onChange={(e) => setShowIssuer(e.target.checked)} />
                      <label className="form-check-label" htmlFor="showIssuer" style={{ color: t.text, fontSize: '.85rem' }}>Include Issuer Info</label>
                    </div>
                    {showIssuer && (
                      <>
                        <div style={{ marginBottom: '.4rem' }}>
                          <input type="text" className="dash-input" placeholder="Issuer Name" value={issuerName} onChange={(e) => setIssuerName(e.target.value)} />
                        </div>
                        <div style={{ marginBottom: '.4rem' }}>
                          <input type="text" className="dash-input" placeholder="Position / Title" value={issuerPosition} onChange={(e) => setIssuerPosition(e.target.value)} />
                        </div>
                        <div style={{ marginBottom: '.4rem' }}>
                          <div className="dash-label">Font Size: {issuerFontSize}px</div>
                          <input type="range" className="form-range" min="10" max="24" value={issuerFontSize} onChange={(e) => setIssuerFontSize(Number(e.target.value))} />
                        </div>
                        <div style={{ marginBottom: '.4rem' }}>
                          <div className="dash-label">Text Align</div>
                          <div style={{ display: 'flex', gap: '.25rem' }}>
                            {['left','center','right'].map(a => (
                              <button key={a} className="dash-btn" onClick={() => setIssuerTextAlign(a)}
                                style={{
                                  flex: 1, textAlign: 'center', fontSize: '.72rem',
                                  background: issuerTextAlign === a ? t.accent : t.cardBg,
                                  color: issuerTextAlign === a ? '#fff' : t.text,
                                  borderColor: issuerTextAlign === a ? t.accent : t.cardBorder,
                                }}>
                                {a.charAt(0).toUpperCase() + a.slice(1)}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                    <hr style={{ borderColor: t.cardBorder, margin: '.6rem 0' }} />
                    <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                      <input className="form-check-input" type="checkbox" id="showSig" checked={showSignature} onChange={(e) => setShowSignature(e.target.checked)} />
                      <label className="form-check-label" htmlFor="showSig" style={{ color: t.text, fontSize: '.85rem' }}>Include Signature</label>
                    </div>
                    {showSignature && (
                      <>
                        <div style={{ display: 'flex', gap: '.25rem', marginBottom: '.5rem' }}>
                          <button className="dash-btn" style={{ flex: 1, textAlign: 'center', background: signatureMode === 'draw' ? t.accent : t.cardBg, color: signatureMode === 'draw' ? '#fff' : t.text, borderColor: signatureMode === 'draw' ? t.accent : t.cardBorder }} onClick={() => setSignatureMode('draw')}>✏ Draw</button>
                          <button className="dash-btn" style={{ flex: 1, textAlign: 'center', background: signatureMode === 'upload' ? t.accent : t.cardBg, color: signatureMode === 'upload' ? '#fff' : t.text, borderColor: signatureMode === 'upload' ? t.accent : t.cardBorder }} onClick={() => setSignatureMode('upload')}>📤 Upload</button>
                        </div>
                        {signatureMode === 'draw' && (
                          <div style={{ marginBottom: '.5rem' }}>
                            <canvas ref={sigCanvasRef} width={480} height={160}
                              style={{ border: `1px dashed ${t.cardBorder}`, borderRadius: 10, cursor: 'crosshair', width: '100%', height: '150px', background: '#fff' }}
                              onMouseDown={sigStartDraw} onMouseMove={sigDraw} onMouseUp={sigStopDraw} onMouseLeave={sigStopDraw} />
                            <button className="dash-btn" style={{ width: '100%', marginTop: '.4rem' }} onClick={sigClear}>Clear Signature</button>
                          </div>
                        )}
                        {signatureMode === 'upload' && (
                          <div style={{ marginBottom: '.5rem' }}>
                            <input type="file" ref={sigFileRef} accept="image/*" onChange={sigUpload} className="dash-input" style={{ padding: '.35rem' }} />
                          </div>
                        )}
                        {signatureDataURL && (
                          <div style={{ textAlign: 'center', marginBottom: '.5rem' }}>
                            <img src={signatureDataURL} alt="Signature" style={{ maxHeight: 60, border: `1px solid ${t.cardBorder}`, borderRadius: 8, padding: 4, background: '#fff' }} />
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '.5rem' }}>
                          <div style={{ flex: 1 }}>
                            <div className="dash-label">Width: {signatureSize.w}px</div>
                            <input type="range" className="form-range" min="40" max="240" value={signatureSize.w} onChange={(e) => setSignatureSize(s => ({...s, w: Number(e.target.value)}))} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div className="dash-label">Height: {signatureSize.h}px</div>
                            <input type="range" className="form-range" min="20" max="120" value={signatureSize.h} onChange={(e) => setSignatureSize(s => ({...s, h: Number(e.target.value)}))} />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* 6. Topics / Description */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header">📝 6. Topics (Optional)</div>
                  <div className="dash-card-body">
                    <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                      <input className="form-check-input" type="checkbox" id="showTopics" checked={showTopics} onChange={(e) => setShowTopics(e.target.checked)} />
                      <label className="form-check-label" htmlFor="showTopics" style={{ color: t.text, fontSize: '.85rem' }}>Include Topics Section</label>
                    </div>
                    {showTopics && (
                      <>
                        <textarea className="dash-input" rows={3} placeholder={"e.g. Web Development, React, Node.js\nor multi-line description..."}
                          value={topicsText} onChange={(e) => setTopicsText(e.target.value)} style={{ resize: 'vertical', marginBottom: '.4rem' }} />
                        <div className="dash-label">Font Size: {topicsFontSize}px</div>
                        <input type="range" className="form-range" min="8" max="24" value={topicsFontSize} onChange={(e) => setTopicsFontSize(Number(e.target.value))} />
                      </>
                    )}
                  </div>
                </div>

                {/* 7. Custom Texts */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>✏️ 7. Custom Texts</span>
                    <button className="dash-btn accent" style={{ padding: '.2rem .6rem', fontSize: '.75rem' }} onClick={addCustomText}>+ Add</button>
                  </div>
                  <div className="dash-card-body">
                    {customTexts.length === 0 && (
                      <div style={{ color: t.textMuted, fontSize: '.82rem', textAlign: 'center', padding: '.5rem 0' }}>
                        No custom texts yet. Click <strong>+ Add</strong> above.
                      </div>
                    )}
                    {customTexts.map((ct, idx) => (
                      <div key={ct.id} style={{ background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: 12, padding: '.6rem', marginBottom: '.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem' }}>
                          <span style={{ color: t.accent, fontWeight: 700, fontSize: '.78rem' }}>Text #{idx + 1}</span>
                          <button className="dash-btn" style={{ padding: '.15rem .5rem', fontSize: '.7rem', color: '#ef4444' }} onClick={() => removeCustomText(ct.id)}>✕ Remove</button>
                        </div>
                        <input type="text" className="dash-input" placeholder="Enter text..." value={ct.text}
                          onChange={(e) => updateCustomText(ct.id, 'text', e.target.value)}
                          style={{ marginBottom: '.35rem', fontSize: '.82rem' }} />
                        <div style={{ display: 'flex', gap: '.35rem', marginBottom: '.35rem' }}>
                          <div style={{ flex: 1 }}>
                            <div className="dash-label">Font</div>
                            <select className="dash-select" value={ct.fontFamily} onChange={(e) => updateCustomText(ct.id, 'fontFamily', e.target.value)} style={{ fontSize: '.78rem', padding: '.3rem' }}>
                              {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                          </div>
                          <div style={{ flex: 0.5 }}>
                            <div className="dash-label">Size</div>
                            <input type="number" className="dash-input" min="8" max="72" value={ct.fontSize}
                              onChange={(e) => updateCustomText(ct.id, 'fontSize', Number(e.target.value))}
                              style={{ fontSize: '.78rem', padding: '.3rem', textAlign: 'center' }} />
                          </div>
                          <div style={{ flex: 0.35 }}>
                            <div className="dash-label">Color</div>
                            <input type="color" value={ct.color} onChange={(e) => updateCustomText(ct.id, 'color', e.target.value)}
                              style={{ width: '100%', height: 30, border: `1px solid ${t.cardBorder}`, borderRadius: 6, padding: 1, cursor: 'pointer' }} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '.25rem', marginBottom: '.35rem' }}>
                          {['normal','bold','italic','bold italic'].map(w => (
                            <button key={w} className="dash-btn" onClick={() => updateCustomText(ct.id, 'fontWeight', w)}
                              style={{
                                flex: 1, textAlign: 'center', fontSize: '.68rem', padding: '.2rem .1rem',
                                background: ct.fontWeight === w ? t.accent : t.cardBg,
                                color: ct.fontWeight === w ? '#fff' : t.text,
                                borderColor: ct.fontWeight === w ? t.accent : t.cardBorder,
                                fontStyle: w.includes('italic') ? 'italic' : 'normal',
                                fontWeight: w.includes('bold') ? 700 : 400,
                              }}>
                              {w === 'normal' ? 'Regular' : w === 'bold' ? 'Bold' : w === 'italic' ? 'Italic' : 'B+I'}
                            </button>
                          ))}
                        </div>
                        <div style={{ display: 'flex', gap: '.25rem' }}>
                          {['left','center','right'].map(a => (
                            <button key={a} className="dash-btn" onClick={() => updateCustomText(ct.id, 'align', a)}
                              style={{
                                flex: 1, textAlign: 'center', fontSize: '.7rem', padding: '.2rem',
                                background: ct.align === a ? t.accent : t.cardBg,
                                color: ct.align === a ? '#fff' : t.text,
                                borderColor: ct.align === a ? t.accent : t.cardBorder,
                              }}>
                              {a.charAt(0).toUpperCase() + a.slice(1)}
                            </button>
                          ))}
                        </div>
                        <div style={{ color: t.textMuted, fontSize: '.72rem', marginTop: '.3rem' }}>
                          Pos: ({Math.round(ct.x)}, {Math.round(ct.y)}) — drag on canvas to reposition
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8. Save */}
                <div className="dash-card" style={{ marginBottom: '1rem' }}>
                  <div className="dash-card-body">
                    <button className="dash-btn accent" style={{ width: '100%', padding: '.55rem' }} onClick={handleSaveDesign}>
                      💾 Save Layout Blueprint
                    </button>
                    {savedTemplateId && (
                      <div style={{ background: t.successBg, color: t.successText, borderRadius: 10, padding: '.4rem .7rem', marginTop: '.5rem', fontSize: '.82rem', textAlign: 'center', fontWeight: 600 }}>
                        Template ID: {savedTemplateId} — ready
                      </div>
                    )}
                  </div>
                </div>

                {/* 9. Production */}
                {savedTemplateId && (
                  <div className="dash-card" style={{ borderLeft: `3px solid ${t.successText}` }}>
                    <div className="dash-card-header" style={{ color: t.successText }}>🚀 9. Production</div>
                    <div className="dash-card-body">
                      <div style={{ marginBottom: '.5rem' }}>
                        <div className="dash-label">Recipients (Excel)</div>
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setExcelFile(e.target.files[0])} className="dash-input" style={{ padding: '.35rem' }} />
                      </div>
                      <div className="form-check form-switch" style={{ marginBottom: '.5rem' }}>
                        <input className="form-check-input" type="checkbox" id="emailCheck"
                          checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} />
                        <label className="form-check-label" htmlFor="emailCheck" style={{ color: t.text, fontSize: '.85rem' }}>Email Certificates?</label>
                      </div>
                      <button className="dash-btn success" style={{ width: '100%', fontWeight: 700 }} onClick={handleGenerate}>
                        ⚡ Generate & Send
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── RIGHT: CANVAS ── */}
              <div className="col-lg-8 col-xl-9" style={{ height: '100%', overflow: 'hidden' }}>
                <div className="dash-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div className="dash-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.5rem' }}>
                    <span>📐 Live Preview</span>
                    <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                      <span className="dash-badge">Name ({Math.round(namePos.x)}, {Math.round(namePos.y)}) W:{Math.round(nameBoxWidth)}</span>
                      <span className="dash-badge">QR ({Math.round(qrPos.x)}, {Math.round(qrPos.y)})</span>
                      <span className="dash-badge">Font: {nameFontFamily} {nameFontSize}px</span>
                    </div>
                  </div>
                  <div className="canvas-scroll-wrapper">
                    <div style={{ border: `1px solid ${t.cardBorder}`, borderRadius: 6, boxShadow: '0 4px 24px rgba(0,0,0,.25)' }}>
                      <Stage width={700} height={500} onMouseDown={(e) => {
                        // Deselect name box when clicking on empty area
                        const clickedOnNameBox = e.target === nameBoxRef.current;
                        if (!clickedOnNameBox && e.target.getParent()?.getParent() !== nameBoxRef.current?.getParent()) {
                          setNameBoxSelected(false);
                        }
                      }}>
                        <Layer>
                          {image ? (
                            <KonvaImage image={image} width={700} height={500} onClick={() => setNameBoxSelected(false)} />
                          ) : (
                            <>
                              <Rect width={700} height={500} fill="#f8f9fa" onClick={() => setNameBoxSelected(false)} />
                              <Text text="Upload a background or pick a preset to start" x={155} y={225} fontSize={19} fill="#adb5bd" />
                              <Text text="📤" x={335} y={260} fontSize={38} />
                            </>
                          )}

                          {/* Draggable + Resizable Name Box */}
                          <Rect
                            ref={nameBoxRef}
                            x={namePos.x} y={namePos.y}
                            width={nameBoxWidth}
                            height={nameFontSize + 12}
                            fill="transparent"
                            stroke={nameBoxSelected ? '#6366f1' : 'rgba(99,102,241,0.35)'}
                            strokeWidth={nameBoxSelected ? 2 : 1}
                            dash={nameBoxSelected ? [] : [4, 4]}
                            cornerRadius={3}
                            draggable
                            onClick={() => setNameBoxSelected(true)}
                            onTap={() => setNameBoxSelected(true)}
                            onDragEnd={(e) => setNamePos({ x: e.target.x(), y: e.target.y() })}
                            onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                            onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            onTransform={() => {
                              const node = nameBoxRef.current;
                              const scaleX = node.scaleX();
                              const newW = Math.max(60, node.width() * scaleX);
                              node.width(newW);
                              node.scaleX(1);
                              node.scaleY(1);
                            }}
                            onTransformEnd={() => {
                              const node = nameBoxRef.current;
                              const scaleX = node.scaleX();
                              const newW = Math.max(60, node.width() * scaleX);
                              node.scaleX(1);
                              node.scaleY(1);
                              node.width(newW);
                              setNameBoxWidth(newW);
                              setNamePos({ x: node.x(), y: node.y() });
                            }}
                          />
                          <Text
                            text="{Student Name}"
                            x={namePos.x + 4} y={namePos.y + 4}
                            width={nameBoxWidth - 8}
                            fontSize={nameFontSize}
                            fontFamily={nameFontFamily}
                            fontStyle={nameFontWeight}
                            fill={nameFontColor}
                            align="center"
                            wrap="none"
                            ellipsis={false}
                            listening={false}
                          />
                          {nameBoxSelected && (
                            <Transformer
                              ref={nameTransformerRef}
                              nodes={nameBoxRef.current ? [nameBoxRef.current] : []}
                              enabledAnchors={['middle-left', 'middle-right']}
                              rotateEnabled={false}
                              flipEnabled={false}
                              keepRatio={false}
                              boundBoxFunc={(oldBox, newBox) => {
                                if (newBox.width < 60) return oldBox;
                                newBox.height = oldBox.height;
                                return newBox;
                              }}
                            />
                          )}

                          {/* Draggable QR */}
                          <Group
                            draggable x={qrPos.x} y={qrPos.y}
                            onDragEnd={(e) => setQrPos({ x: e.target.x(), y: e.target.y() })}
                            onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                            onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                          >
                            <Rect width={qrSize} height={qrSize} fill="white" shadowBlur={4} cornerRadius={4} />
                            <KonvaImage image={qrImage} width={qrSize} height={qrSize} />
                          </Group>

                          {/* Draggable Date */}
                          {showDate && (
                            <Text
                              text={`Date Issued:\n${new Date().toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}`}
                              x={datePos.x} y={datePos.y}
                              fontSize={dateFontSize}
                              fontFamily={nameFontFamily}
                              fill={nameFontColor}
                              draggable
                              onDragEnd={(e) => setDatePos({ x: e.target.x(), y: e.target.y() })}
                              onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                              onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            />
                          )}

                          {/* Draggable Cert ID */}
                          {showCertId && (
                            <Text
                              text="ID: CERT-XXXXXXXXX-XXX"
                              x={certIdPos.x} y={certIdPos.y}
                              fontSize={certIdFontSize}
                              fontFamily={nameFontFamily}
                              fill={nameFontColor}
                              opacity={0.5}
                              draggable
                              onDragEnd={(e) => setCertIdPos({ x: e.target.x(), y: e.target.y() })}
                              onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                              onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            />
                          )}

                          {/* Draggable Topics */}
                          {showTopics && topicsText && (
                            <Text
                              text={topicsText}
                              x={topicsPos.x} y={topicsPos.y}
                              fontSize={topicsFontSize}
                              fontFamily={nameFontFamily}
                              fill={nameFontColor}
                              draggable
                              onDragEnd={(e) => setTopicsPos({ x: e.target.x(), y: e.target.y() })}
                              onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                              onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            />
                          )}

                          {/* Draggable Issuer Info */}
                          {showIssuer && (
                            <Group
                              draggable x={issuerPos.x} y={issuerPos.y}
                              onDragEnd={(e) => setIssuerPos({ x: e.target.x(), y: e.target.y() })}
                              onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                              onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            >
                              <Text text={issuerName || '{Issuer Name}'} fontSize={issuerFontSize} fontFamily={nameFontFamily} fontStyle="bold" fill={nameFontColor}
                                align={issuerTextAlign} width={issuerTextAlign !== 'left' ? 200 : undefined} />
                              {issuerPosition ? (
                                <Text text={issuerPosition} y={issuerFontSize + 4} fontSize={issuerFontSize - 2} fontFamily={nameFontFamily} fill={nameFontColor}
                                  align={issuerTextAlign} width={issuerTextAlign !== 'left' ? 200 : undefined} />
                              ) : null}
                            </Group>
                          )}

                          {/* Draggable Signature */}
                          {showSignature && sigKonvaImage && (
                            <Group
                              draggable x={signaturePos.x} y={signaturePos.y}
                              onDragEnd={(e) => setSignaturePos({ x: e.target.x(), y: e.target.y() })}
                              onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                              onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                            >
                              <KonvaImage image={sigKonvaImage} width={signatureSize.w} height={signatureSize.h} />
                            </Group>
                          )}

                          {/* Draggable Custom Texts */}
                          {customTexts.map(ct => {
                            const isItalicCT = ct.fontWeight.includes('italic');
                            const isBoldCT = ct.fontWeight.includes('bold');
                            const ctFontStyle = (isItalicCT && isBoldCT) ? 'italic bold' : isItalicCT ? 'italic' : isBoldCT ? 'bold' : 'normal';
                            return (
                              <Text
                                key={ct.id}
                                text={ct.text || '(empty)'}
                                x={ct.x} y={ct.y}
                                fontSize={ct.fontSize}
                                fontFamily={ct.fontFamily}
                                fontStyle={ctFontStyle}
                                fill={ct.color}
                                align={ct.align}
                                width={ct.align !== 'left' ? 200 : undefined}
                                draggable
                                onDragEnd={(e) => {
                                  const nx = e.target.x(), ny = e.target.y();
                                  setCustomTexts(prev => prev.map(c => c.id === ct.id ? { ...c, x: nx, y: ny } : c));
                                }}
                                onMouseEnter={(e) => { e.target.getStage().container().style.cursor = 'grab'; }}
                                onMouseLeave={(e) => { e.target.getStage().container().style.cursor = 'default'; }}
                              />
                            );
                          })}
                        </Layer>
                      </Stage>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════ */}
        {/* TAB: TEMPLATES                              */}
        {/* ════════════════════════════════════════════ */}
        {activeTab === TABS.TEMPLATES && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '.5rem' }}>
              <div>
                <h4 style={{ fontWeight: 700, margin: 0, color: t.text }}>Templates</h4>
                <small style={{ color: t.textMuted }}>Manage saved certificate designs.</small>
              </div>
              <button className="dash-btn accent" onClick={() => { handleReset(); setActiveTab(TABS.WORKSPACE); }}>
                ＋ New Template
              </button>
            </div>

            {loadingTemplates ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: t.accent }}><div className="spinner-border"></div></div>
            ) : templates.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: t.textMuted }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📂</div>
                <h5 style={{ color: t.text }}>No Templates Yet</h5>
                <p>Go to the <strong>Workspace</strong> tab to create your first certificate design.</p>
              </div>
            ) : (
              <div className="row g-3">
                {templates.map(tpl => (
                  <div key={tpl.id} className="col-md-6 col-lg-4">
                    <div className="dash-card" style={{ height: '100%', overflow: 'hidden' }}>
                      <div style={{ position: 'relative' }}>
                        <img src={`${API_BASE_URL}${tpl.image_path}`}
                          style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: '12px 12px 0 0' }}
                          alt={tpl.name} onError={(e) => { e.target.src = 'https://via.placeholder.com/400x180?text=No+Preview'; }} />
                        <span className="dash-badge" style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,.65)', color: '#fff' }}>ID: {tpl.id}</span>
                      </div>
                      <div style={{ padding: '.75rem 1rem' }}>
                        <h6 style={{ fontWeight: 700, margin: '0 0 .15rem', color: t.text }}>{tpl.name}</h6>
                        <small style={{ color: t.textMuted, display: 'block', marginBottom: '.5rem' }}>
                          {tpl.cert_count} certificate{tpl.cert_count !== 1 ? 's' : ''} issued
                        </small>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.25rem', marginBottom: '.5rem' }}>
                          <span className="dash-badge">Name: ({tpl.name_x}, {tpl.name_y})</span>
                          <span className="dash-badge">QR: ({tpl.qr_x}, {tpl.qr_y})</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '.4rem', padding: '0 1rem .75rem', borderTop: `1px solid ${t.cardBorder}`, paddingTop: '.6rem' }}>
                        <button className="dash-btn" style={{ flex: 1 }} onClick={() => handleReuseTemplate(tpl)}>🔄 Reuse</button>
                        <button className="dash-btn" style={{ flex: 1 }} onClick={() => { setHistoryFilter(tpl.id); setActiveTab(TABS.HISTORY); }}>📜 Certs</button>
                        <button className="dash-btn" style={{ color: '#ef4444' }} onClick={() => handleDeleteTemplate(tpl.id)}>🗑️</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════ */}
        {/* TAB: HISTORY                                */}
        {/* ════════════════════════════════════════════ */}
        {activeTab === TABS.HISTORY && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <div className="history-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '.5rem' }}>
              <div>
                <h4 style={{ fontWeight: 700, margin: 0, color: t.text }}>Certificate History</h4>
                <small style={{ color: t.textMuted }}>
                  {historyFilter ? `Filtered by Template ID: ${historyFilter}` : 'Showing all recent certificates (up to 200)'}
                </small>
              </div>
              <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                <input type="text" className="dash-input" placeholder="🔍 Search name, event, UUID..."
                  value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ width: 260 }} />
                {historyFilter && (
                  <button className="dash-btn" onClick={() => setHistoryFilter('')}>✕ Clear Filter</button>
                )}
              </div>
            </div>

            {loadingCerts ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: t.accent }}><div className="spinner-border"></div></div>
            ) : filteredCerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: t.textMuted }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📜</div>
                <h5 style={{ color: t.text }}>No Certificates Found</h5>
                <p>{searchTerm ? 'Try a different search term.' : 'Generate certificates from the Workspace tab.'}</p>
              </div>
            ) : (
              <div className="dash-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th style={{ paddingLeft: '1rem' }}>Recipient</th>
                        <th>Email</th>
                        <th>Event</th>
                        <th>UUID</th>
                        <th>Date</th>
                        <th style={{ textAlign: 'right', paddingRight: '1rem' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCerts.map(cert => (
                        <tr key={cert.uuid || cert.id}>
                          <td style={{ paddingLeft: '1rem', fontWeight: 600 }}>{cert.recipient_name}</td>
                          <td style={{ color: t.textMuted, fontSize: '.85rem' }}>{cert.recipient_email || '\u2014'}</td>
                          <td><span className="dash-badge" style={{ background: t.accent + '22', color: t.accent }}>{cert.event_name}</span></td>
                          <td><code style={{ fontSize: '.8rem', color: t.accent }}>{cert.uuid}</code></td>
                          <td style={{ fontSize: '.85rem', color: t.textMuted }}>{cert.created_at ? new Date(cert.created_at).toLocaleDateString() : '\u2014'}</td>
                          <td style={{ textAlign: 'right', paddingRight: '1rem' }}>
                            <div style={{ display: 'flex', gap: '.25rem', justifyContent: 'flex-end' }}>
                              <button className="dash-btn" onClick={() => handleDownloadCert(cert.uuid)} title="Download">⬇️</button>
                              <a href={`/verify/${cert.uuid}`} target="_blank" rel="noreferrer" className="dash-btn" title="Verify page" style={{ textDecoration: 'none' }}>🔗</a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ background: t.cardBg, color: t.textMuted, fontSize: '.82rem', textAlign: 'center', padding: '.5rem', borderTop: `1px solid ${t.cardBorder}` }}>
                  Showing {filteredCerts.length} certificate{filteredCerts.length !== 1 ? 's' : ''}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
    </>
  );
}

export default Dashboard;