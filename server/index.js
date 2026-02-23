// ─────────────────────────────────────────────────────────────
//  CertifyHub — Hardened Production Server
// ─────────────────────────────────────────────────────────────
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const { body, param, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const xlsx = require('xlsx');
const { createCanvas, loadImage } = require('canvas');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// ─── Environment Variables ───
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const BACKEND_URL = process.env.BACKEND_URL || `http://localhost:${PORT}`;
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

// Validate required env vars at startup
const requiredEnv = ['JWT_SECRET', 'ADMIN_PASSWORD', 'DB_HOST', 'DB_USER', 'DB_NAME'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// ─── Express App ───
const app = express();

// Trust proxy (required for Azure App Service behind load balancer)
app.set('trust proxy', 1);

// ─── Security Headers (Helmet) ───
app.use(helmet({
  contentSecurityPolicy: isProduction ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:", BACKEND_URL],
      connectSrc: ["'self'", BACKEND_URL],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    }
  } : false,
  hsts: isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  crossOriginEmbedderPolicy: false, // Allow loading certificate images
}));

// ─── HTTPS Redirect (Production Only) ───
if (isProduction) {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// ─── CORS — Restricted to Frontend Origin ───
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true, // Required for cookies
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Body Parsing & Cookies ───
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false, limit: '2mb' }));
app.use(cookieParser());

// ─── Rate Limiting ───
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: { error: 'Too many login attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);

// ─── Email Transporter ───
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ─── Auto-migration ───
db.query("ALTER TABLE templates ADD COLUMN style_config TEXT")
  .then(() => console.log('✅ Added style_config column'))
  .catch(() => {});

db.query("ALTER TABLE templates MODIFY COLUMN style_config MEDIUMTEXT")
  .then(() => console.log('✅ Upgraded style_config to MEDIUMTEXT'))
  .catch(() => {});

// ─── Static File Serving ───
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Multer Configuration (with file validation) ───
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
const ALLOWED_EXCEL_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
];
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_EXCEL_SIZE = 5 * 1024 * 1024;  // 5 MB

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid image type. Allowed: ${ALLOWED_IMAGE_TYPES.join(', ')}`));
    }
  }
});

const excelUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, 'uploads');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, `excel-${Date.now()}${path.extname(file.originalname)}`);
    }
  }),
  limits: { fileSize: MAX_EXCEL_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext) || ALLOWED_EXCEL_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Please upload an Excel (.xlsx, .xls) or CSV file.'));
    }
  }
});

// ─── Validation Helpers ───
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array().map(e => e.msg) });
  }
  next();
};

// Sanitize string — strip HTML/script tags
const sanitizeStr = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/<[^>]*>/g, '').replace(/[<>"'&]/g, '').trim();
};

// ─── JWT Helper: Set Token as HttpOnly Cookie ───
const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 60 * 60 * 1000, // 1 hour
    path: '/',
  });
};

// ═══════════════════════════════════════════════════════════════
//  1. ADMIN LOGIN ROUTE (Rate Limited)
// ═══════════════════════════════════════════════════════════════
app.post('/api/login',
  loginLimiter,
  body('password').isString().isLength({ min: 1, max: 128 }).withMessage('Password is required'),
  handleValidationErrors,
  (req, res) => {
    const { password } = req.body;

    if (password === process.env.ADMIN_PASSWORD) {
      const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });

      // Set HttpOnly cookie
      setTokenCookie(res, token);

      // Also return token in response for backward compatibility
      res.json({ success: true, token });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  }
);

// ═══════════════════════════════════════════════════════════════
//  2. LOGOUT ROUTE — Clear token cookie
// ═══════════════════════════════════════════════════════════════
app.post('/api/logout', (req, res) => {
  res.clearCookie('token', { path: '/' });
  res.json({ success: true, message: 'Logged out' });
});

// ═══════════════════════════════════════════════════════════════
//  3. AUTH MIDDLEWARE — Accepts cookie OR Authorization header
// ═══════════════════════════════════════════════════════════════
const verifyToken = (req, res, next) => {
  // Priority: HttpOnly cookie > Authorization header
  let token = req.cookies?.token;

  if (!token) {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    }
  }

  if (!token) {
    return res.status(403).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch (err) {
    res.clearCookie('token', { path: '/' });
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  return next();
};

// ═══════════════════════════════════════════════════════════════
//  4. SAVE TEMPLATE (Protected + Validated)
// ═══════════════════════════════════════════════════════════════
app.post('/api/save-template', verifyToken, imageUpload.single('image'), async (req, res) => {
  try {
    const { name_x, name_y, qr_x, qr_y, templateName, style_config } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!imagePath) return res.status(400).json({ error: 'Image is required' });

    // Validate and sanitize template name
    const safeName = sanitizeStr(templateName || 'Untitled Cert').substring(0, 100);

    // Validate coordinates are numbers
    const coords = { name_x, name_y, qr_x, qr_y };
    for (const [key, val] of Object.entries(coords)) {
      if (val !== undefined && isNaN(Number(val))) {
        return res.status(400).json({ error: `Invalid coordinate value for ${key}` });
      }
    }

    // Validate style_config is valid JSON if provided
    if (style_config) {
      try { JSON.parse(style_config); } catch {
        return res.status(400).json({ error: 'Invalid style configuration' });
      }
    }

    const [result] = await db.query(
      `INSERT INTO templates (name, image_path, name_x, name_y, qr_x, qr_y, style_config) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [safeName, imagePath, name_x, name_y, qr_x, qr_y, style_config || '{}']
    );

    res.json({ message: '✅ Template Saved!', templateId: result.insertId });
    console.log('Saved Template ID:', result.insertId);

  } catch (err) {
    console.error('Save template error:', err.message);
    res.status(500).json({ error: 'Failed to save template' });
  }
});

// ═══════════════════════════════════════════════════════════════
//  5. GENERATE BULK CERTIFICATES (Protected + Validated)
// ═══════════════════════════════════════════════════════════════
app.post('/api/generate-bulk', verifyToken, excelUpload.single('excel'), async (req, res) => {
  try {
    const { templateId, sendEmails } = req.body;
    const excelFile = req.file;

    if (!templateId || !excelFile) {
      return res.status(400).json({ error: 'Missing Template ID or Excel File' });
    }

    // Validate templateId is numeric
    if (isNaN(Number(templateId))) {
      return res.status(400).json({ error: 'Invalid Template ID' });
    }

    const [templates] = await db.query('SELECT * FROM templates WHERE id = ?', [templateId]);
    if (templates.length === 0) return res.status(404).json({ error: 'Template not found' });
    const template = templates[0];

    const workbook = xlsx.readFile(excelFile.path);
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Limit rows to prevent abuse
    if (data.length > 500) {
      return res.status(400).json({ error: 'Excel file exceeds maximum of 500 rows' });
    }

    // Clean up uploaded excel file after reading
    try { fs.unlinkSync(excelFile.path); } catch {}

    const outputDir = path.join(__dirname, 'generated_certs');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const generatedFiles = [];
    let emailCount = 0;

    for (const row of data) {
      const rawName = row.Name || row.name || row['Student Name'];
      const studentEmail = row.Email || row.email;

      if (!rawName) continue;

      // Sanitize student name
      const studentName = sanitizeStr(String(rawName)).substring(0, 100);
      if (!studentName) continue;

      // Generate unique certificate ID
      const uniqueID = `CERT-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const verifyURL = `${FRONTEND_URL}/verify/${uniqueID}`;

      // Apply saved text style or defaults
      const style = template.style_config ? JSON.parse(template.style_config) : {};

      // ── HD Scale Factor: render at 3x the design canvas for high quality ──
      const S = 3; // scale factor (700×500 design → 2100×1500 output)
      const qrDataURL = await QRCode.toDataURL(verifyURL, { width: (style.qrSize || 80) * S, margin: 1 });

      const canvas = createCanvas(700 * S, 500 * S);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const bgImage = await loadImage(path.join(__dirname, template.image_path));
      ctx.drawImage(bgImage, 0, 0, 700 * S, 500 * S);
      const fontSize = style.fontSize || 35;
      const fontFamily = style.fontFamily || 'Arial';
      const fontColor = style.fontColor || '#000000';
      const rawWeight = style.fontWeight || 'bold';
      const qrSz = (style.qrSize || 80) * S;

      const nameX = Number(template.name_x) * S;
      const nameY = Number(template.name_y) * S;
      const qrX = Number(template.qr_x) * S;
      const qrY = Number(template.qr_y) * S;

      const isItalic = rawWeight.includes('italic');
      const isBold = rawWeight.includes('bold');
      const fontStyle = isItalic ? 'italic' : 'normal';
      const fontWeight = isBold ? 'bold' : 'normal';

      // Use the name bounding box width from the admin's design (with padding), scaled
      const nameBoxW = (style.nameBoxWidth || 350) * S;
      const maxNameWidth = nameBoxW - 8 * S;

      // Auto-scale font size for long names so they fit within the bounding box
      let adjustedFontSize = fontSize * S;
      ctx.font = `${fontStyle} ${fontWeight} ${adjustedFontSize}px ${fontFamily}`;
      let nameMetrics = ctx.measureText(studentName);
      while (nameMetrics.width > maxNameWidth && adjustedFontSize > 14 * S) {
        adjustedFontSize -= 1;
        ctx.font = `${fontStyle} ${fontWeight} ${adjustedFontSize}px ${fontFamily}`;
        nameMetrics = ctx.measureText(studentName);
      }

      ctx.fillStyle = fontColor;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      // Center the name within the bounding box
      const nameCenterX = nameX + nameBoxW / 2;
      ctx.fillText(studentName, nameCenterX, nameY + 4 * S);

      const qrImage = await loadImage(qrDataURL);
      ctx.drawImage(qrImage, qrX, qrY, qrSz, qrSz);

      // ── Render optional certificate details (all scaled by S) ──
      if (style.showDate !== false) {
        const dfs = (style.dateFontSize || 14) * S;
        const dp = style.datePos || { x: 80, y: 420 };
        ctx.font = `normal normal ${dfs}px ${fontFamily}`;
        ctx.fillStyle = fontColor;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        ctx.fillText('Date Issued:', Number(dp.x) * S, Number(dp.y) * S);
        ctx.fillText(dateStr, Number(dp.x) * S, Number(dp.y) * S + dfs + 4 * S);
      }
      if (style.showCertId !== false) {
        const cfs = (style.certIdFontSize || 10) * S;
        const cp = style.certIdPos || { x: 280, y: 470 };
        ctx.font = `normal normal ${cfs}px ${fontFamily}`;
        ctx.fillStyle = fontColor;
        ctx.globalAlpha = 0.5;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillText('ID: ' + uniqueID, Number(cp.x) * S, Number(cp.y) * S);
        ctx.globalAlpha = 1;
      }
      if (style.showTopics && style.topicsText) {
        const tfs = (style.topicsFontSize || 12) * S;
        const tp = style.topicsPos || { x: 200, y: 300 };
        ctx.font = `normal normal ${tfs}px ${fontFamily}`;
        ctx.fillStyle = fontColor;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        const tlines = style.topicsText.split('\n');
        tlines.forEach((line, i) => {
          ctx.fillText(line, Number(tp.x) * S, Number(tp.y) * S + i * (tfs + 4 * S));
        });
      }
      if (style.showIssuer && style.issuerName) {
        const ifs = (style.issuerFontSize || 14) * S;
        const ip = style.issuerPos || { x: 480, y: 430 };
        const issAlign = style.issuerTextAlign || 'left';
        ctx.textBaseline = 'top';
        let issX = Number(ip.x) * S;
        if (issAlign === 'center') issX += 100 * S;
        else if (issAlign === 'right') issX += 200 * S;
        ctx.textAlign = issAlign;
        ctx.font = `normal bold ${ifs}px ${fontFamily}`;
        ctx.fillStyle = fontColor;
        ctx.fillText(style.issuerName, issX, Number(ip.y) * S);
        if (style.issuerPosition) {
          ctx.font = `normal normal ${ifs - 2 * S}px ${fontFamily}`;
          ctx.fillText(style.issuerPosition, issX, Number(ip.y) * S + ifs + 4 * S);
        }
        ctx.textAlign = 'left';
      }
      if (style.showSignature && style.signatureDataURL) {
        try {
          const sigImg = await loadImage(style.signatureDataURL);
          const sp = style.signaturePos || { x: 490, y: 360 };
          const ss = style.signatureSize || { w: 120, h: 50 };
          ctx.drawImage(sigImg, Number(sp.x) * S, Number(sp.y) * S, Number(ss.w) * S, Number(ss.h) * S);
        } catch (sigErr) {
          console.error('Failed to load signature image:', sigErr.message);
        }
      }
      if (Array.isArray(style.customTexts)) {
        for (const ct of style.customTexts) {
          if (!ct.text) continue;
          const ctIsItalic = (ct.fontWeight || '').includes('italic');
          const ctIsBold = (ct.fontWeight || '').includes('bold');
          const ctFontStyle = ctIsItalic ? 'italic' : 'normal';
          const ctFontWeight = ctIsBold ? 'bold' : 'normal';
          const ctFs = (ct.fontSize || 16) * S;
          ctx.font = `${ctFontStyle} ${ctFontWeight} ${ctFs}px ${ct.fontFamily || 'Arial'}`;
          ctx.fillStyle = ct.color || '#000000';
          ctx.textBaseline = 'top';
          const ctAlign = ct.align || 'left';
          let ctX = Number(ct.x || 200) * S;
          if (ctAlign === 'center') ctX += 100 * S;
          else if (ctAlign === 'right') ctX += 200 * S;
          ctx.textAlign = ctAlign;
          const ctLines = ct.text.split('\n');
          ctLines.forEach((line, i) => {
            ctx.fillText(line, ctX, Number(ct.y || 250) * S + i * (ctFs + 4 * S));
          });
          ctx.textAlign = 'left';
        }
      }

      const fileName = path.join('generated_certs', `${uniqueID}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(fileName, buffer);

      await db.query(
        `INSERT INTO certificates (uuid, recipient_name, recipient_email, template_id) VALUES (?, ?, ?, ?)`,
        [uniqueID, studentName, studentEmail || null, templateId]
      );

      generatedFiles.push(fileName);

      // Send email if requested and email is valid
      if (sendEmails === 'true' && studentEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) {
        try {
          await transporter.sendMail({
            from: `"CertifyHub System" <${process.env.EMAIL_USER}>`,
            to: studentEmail,
            subject: `Your Certificate for ${template.name}`,
            text: `Hello ${studentName},\n\nCongratulations! Attached is your certificate for ${template.name}.\n\nYou can also verify it here: ${verifyURL}\n\nBest,\nCertifyHub Team`,
            attachments: [{ filename: `${studentName}-Certificate.png`, path: fileName }]
          });
          emailCount++;
        } catch (emailErr) {
          console.error('Failed to send email:', emailErr.message);
        }
      }
    }

    res.json({
      message: `✅ Generated ${generatedFiles.length} certificates. Sent ${emailCount} emails.`,
      files: generatedFiles
    });

  } catch (err) {
    console.error('Generation error:', err.message);
    res.status(500).json({ error: 'Certificate generation failed' });
  }
});

// ═══════════════════════════════════════════════════════════════
//  6. VERIFY CERTIFICATE (Public)
// ═══════════════════════════════════════════════════════════════
app.get('/api/verify/:uuid',
  param('uuid').matches(/^CERT-\d+-\d+$/).withMessage('Invalid certificate ID format'),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { uuid } = req.params;

      const [results] = await db.query(
        `SELECT c.recipient_name, c.created_at, t.name as event_name 
         FROM certificates c
         JOIN templates t ON c.template_id = t.id
         WHERE c.uuid = ?`,
        [uuid]
      );

      if (results.length === 0) {
        return res.status(404).json({ valid: false, message: 'Certificate not found' });
      }

      const cert = results[0];
      res.json({
        valid: true,
        recipient_name: cert.recipient_name,
        event_name: cert.event_name,
        issue_date: cert.created_at,
        cert_image: `/generated_certs/${uuid}.png`
      });

    } catch (err) {
      console.error('Verify error:', err.message);
      res.status(500).json({ error: 'Verification failed' });
    }
  }
);

// ─── 7. List All Templates ───
app.get('/api/templates', verifyToken, async (req, res) => {
  try {
    const [templates] = await db.query(
      `SELECT t.*, 
        (SELECT COUNT(*) FROM certificates c WHERE c.template_id = t.id) as cert_count
       FROM templates t ORDER BY t.id DESC`
    );
    res.json(templates);
  } catch (err) {
    console.error('Templates list error:', err.message);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

// ─── 8. Delete a Template ───
app.delete('/api/templates/:id',
  verifyToken,
  param('id').isInt({ min: 1 }).withMessage('Invalid template ID'),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;
      await db.query('DELETE FROM certificates WHERE template_id = ?', [id]);
      const [rows] = await db.query('SELECT image_path FROM templates WHERE id = ?', [id]);
      if (rows.length > 0 && rows[0].image_path) {
        const filePath = path.join(__dirname, rows[0].image_path);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      await db.query('DELETE FROM templates WHERE id = ?', [id]);
      res.json({ message: 'Template deleted' });
    } catch (err) {
      console.error('Delete error:', err.message);
      res.status(500).json({ error: 'Delete failed' });
    }
  }
);

// ─── 9. Get Certificates by Template ───
app.get('/api/certificates', verifyToken, async (req, res) => {
  try {
    const { templateId } = req.query;
    let sql, params;
    if (templateId) {
      if (isNaN(Number(templateId))) return res.status(400).json({ error: 'Invalid template ID' });
      sql = `SELECT c.*, t.name as event_name FROM certificates c JOIN templates t ON c.template_id = t.id WHERE c.template_id = ? ORDER BY c.created_at DESC`;
      params = [templateId];
    } else {
      sql = `SELECT c.*, t.name as event_name FROM certificates c JOIN templates t ON c.template_id = t.id ORDER BY c.created_at DESC LIMIT 200`;
      params = [];
    }
    const [certs] = await db.query(sql, params);
    res.json(certs);
  } catch (err) {
    console.error('Certificates list error:', err.message);
    res.status(500).json({ error: 'Failed to load certificates' });
  }
});

// ─── 10. Dashboard Stats ───
app.get('/api/stats', verifyToken, async (req, res) => {
  try {
    const [[{ templateCount }]] = await db.query('SELECT COUNT(*) as templateCount FROM templates');
    const [[{ certCount }]]     = await db.query('SELECT COUNT(*) as certCount FROM certificates');
    const [[{ emailCount }]]    = await db.query("SELECT COUNT(*) as emailCount FROM certificates WHERE recipient_email IS NOT NULL AND recipient_email != ''");
    res.json({ templateCount, certCount, emailCount });
  } catch (err) {
    console.error('Stats error:', err.message);
    res.status(500).json({ error: 'Failed to load stats' });
  }
});

// ─── 11. Download Certificate ───
app.get('/api/certificates/:uuid/download',
  verifyToken,
  param('uuid').matches(/^CERT-\d+-\d+$/).withMessage('Invalid certificate ID format'),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { uuid } = req.params;
      const filePath = path.join(__dirname, 'generated_certs', `${uuid}.png`);
      if (fs.existsSync(filePath)) {
        res.download(filePath, `${uuid}.png`);
      } else {
        res.status(404).json({ error: 'File not found' });
      }
    } catch (err) {
      console.error('Download error:', err.message);
      res.status(500).json({ error: 'Download failed' });
    }
  }
);

// ─── 12. Serve Generated Certs Statically ───
app.use('/generated_certs', express.static(path.join(__dirname, 'generated_certs')));

// ─── 13. Serve React Frontend in Production ───
if (isProduction) {
  const clientBuild = path.join(__dirname, 'public');
  app.use(express.static(clientBuild));
  // SPA fallback — serve index.html for any non-API route
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientBuild, 'index.html'));
  });
}

// ─── Multer Error Handler ───
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB for images, 5MB for Excel files.' });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err.message && err.message.includes('Invalid')) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

// ─── Global Error Handler ───
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: isProduction ? 'Internal server error' : err.message });
});

// Health check (dev only — production serves React app at /)
if (!isProduction) {
  app.get('/', (req, res) => res.send('✅ CertifyHub Backend is Running!'));
}

// ─── Start Server ───
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} [${NODE_ENV}]`);
  if (!isProduction) {
    console.log(`   Frontend: ${FRONTEND_URL}`);
    console.log(`   Backend:  ${BACKEND_URL}`);
  }
});
