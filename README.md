<p align="center">
  <img src="https://img.shields.io/badge/CertifyHub-Certificate%20System-6366f1?style=for-the-badge&logo=award&logoColor=white" alt="CertifyHub" />
</p>

<h1 align="center">CertifyHub</h1>

<p align="center">
  <b>A modern, full-stack certificate generation and verification platform</b><br/>
  <sub>Design · Generate · Email · Verify — all in one place</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
</p>

---

## About

**CertifyHub** is a personal project developed for an HRMO (Human Resource Management Office) employee to streamline the process of creating, issuing, and verifying digital certificates. It replaces the tedious manual workflow of generating individual certificates with a powerful, automated system that can produce hundreds of personalized, QR-verified certificates in seconds.

The platform features a visual drag-and-drop certificate designer, bulk generation from Excel files, automated email delivery, and a public verification portal where anyone can authenticate a certificate by scanning its QR code or entering its unique ID.

---

## Features

### 🎨 Visual Certificate Designer
- **Drag-and-drop canvas editor** powered by Konva.js (700×500 design canvas)
- **5 built-in certificate presets**: Classic Formal, Modern Purple, Elegant Gold, Tech Dark, Minimal Clean
- Upload custom background images or use presets
- Resizable name bounding box with auto-font-scaling for long names
- Configurable text styles: 8 web-safe fonts, adjustable size/color/weight (bold, italic)
- Draggable QR code with adjustable size
- Optional elements: date issued, certificate ID, issuer info, signature, topics, unlimited custom texts

### ⚡ Bulk Certificate Generation
- Upload an **Excel/CSV** file with recipient names and emails
- Generates **high-definition certificates** at 3× resolution (2100×1500px) for print quality
- Each certificate gets a **unique ID** (e.g., `CERT-1707533524542-6435`)
- Embedded **QR code** linking to the public verification page
- Supports up to **500 recipients** per batch

### 📧 Automated Email Delivery
- Optional email delivery via Gmail SMTP
- Each recipient receives their personalized certificate as an attachment
- Includes a verification link in the email body

### 🔐 QR Code Verification
- **Public verification portal** — no login required
- Verify by scanning the QR code or entering the certificate ID manually
- Displays: recipient name, event name, issue date, and certificate image
- Animated success/failure states with shield icons

### 📊 Admin Dashboard
- **Three-tab interface**: Workspace, Templates, History
- Real-time stats: templates count, certificates issued, emails recorded
- Template management: reuse, delete, view associated certificates
- Certificate history: searchable/filterable table with download and verify links
- Responsive design with mobile sidebar navigation

### 🎭 Theming
- **3 built-in themes**: Dark, Light, Midnight
- 30+ color tokens per theme for consistent styling
- Theme preference persisted to localStorage

### 🔒 Security
- JWT authentication via HttpOnly cookies (with `secure` + `sameSite` flags)
- Helmet.js security headers (CSP, HSTS, X-Frame-Options, etc.)
- Rate limiting: 10 login attempts per 15 minutes, 100 API requests per minute
- Input validation and sanitization (express-validator)
- File upload restrictions (type whitelist + size limits)
- Parameterized SQL queries (prevents SQL injection)
- CORS restricted to frontend origin
- HTTPS redirect in production

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, Vite 7, React Router v7, Konva.js (canvas), React Bootstrap, Axios |
| **Backend** | Node.js 20+, Express 5, JWT, Multer, node-canvas, QRCode, Nodemailer |
| **Database** | MySQL 8.0 (via mysql2 connection pool) |
| **Deployment** | Azure App Service (backend) + Azure Static Web Apps (frontend) |

---

## Project Structure

```
certifyhub/
├── client/                     # React frontend (Vite)
│   ├── public/
│   │   └── staticwebapp.config.json
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx   # Main admin UI (visual designer + templates + history)
│   │   │   ├── Home.jsx        # Landing page
│   │   │   ├── Login.jsx       # Admin login
│   │   │   └── Verify.jsx      # Public certificate verification
│   │   ├── App.jsx             # Router setup
│   │   ├── App.css
│   │   ├── config.js           # API base URL configuration
│   │   ├── index.css           # Global styles
│   │   ├── main.jsx            # Entry point
│   │   └── ThemeContext.jsx     # Theme provider (Dark/Light/Midnight)
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                     # Express.js backend
│   ├── index.js                # Main server (routes, middleware, cert generation)
│   ├── db.js                   # MySQL connection pool
│   ├── startup.sh              # Azure App Service startup script
│   ├── generated_certs/        # Output directory for generated certificate PNGs
│   ├── uploads/                # Uploaded template backgrounds and Excel files
│   ├── public/                 # Production build of the React frontend
│   ├── .env.example            # Environment variable template
│   └── package.json
│
├── AZURE_DEPLOY.md             # Azure deployment guide
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** 20 LTS or higher
- **MySQL** 8.0 or higher
- **npm** (comes with Node.js)
- A **Gmail account** with an [App Password](https://support.google.com/accounts/answer/185833) (for email delivery)

### 1. Clone the Repository

```bash
git clone https://github.com/Raver-Miradora/certifyhub.git
cd certifyhub
```

### 2. Set Up the Database

Log in to MySQL and create the database and tables:

```sql
CREATE DATABASE certifyhub_db;
USE certifyhub_db;

CREATE TABLE templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  name_x INT DEFAULT 300,
  name_y INT DEFAULT 240,
  qr_x INT DEFAULT 50,
  qr_y INT DEFAULT 50,
  style_config MEDIUMTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE certificates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(50) UNIQUE NOT NULL,
  recipient_name VARCHAR(100) NOT NULL,
  recipient_email VARCHAR(255),
  template_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES templates(id)
);
```

### 3. Configure Environment Variables

```bash
cd server
cp .env.example .env
```

Edit `server/.env` with your actual values:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASS=your_mysql_password
DB_NAME=certifyhub_db
DB_SSL=false

JWT_SECRET=your_random_64_character_string
ADMIN_PASSWORD=your_admin_password

EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> **Tip:** Generate a secure JWT secret with:
> ```bash
> node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
> ```

### 4. Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

> **Note:** The `canvas` package requires native build dependencies. On Linux/macOS, you may need:
> ```bash
> # Ubuntu/Debian
> sudo apt-get install build-essential libcairo2-dev libjpeg-dev libpango1.0-dev libgif-dev librsvg2-dev
>
> # macOS
> brew install pkg-config cairo pango libpng jpeg giflib librsvg
> ```

### 5. Run the Application

Open two terminal windows:

```bash
# Terminal 1: Start the backend
cd server
npm run dev

# Terminal 2: Start the frontend
cd client
npm run dev
```

The application will be available at:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

---

## Usage

### 1. Login
Navigate to http://localhost:5173/login and enter the admin password you configured in `.env`.

### 2. Design a Certificate
- Go to the **Workspace** tab
- Enter an event/certificate name
- Upload a background image or select a preset template
- Drag elements on the canvas: name placeholder, QR code, date, etc.
- Customize fonts, colors, and optional elements (issuer, signature, topics)

### 3. Save & Generate
- Click **Save Layout Blueprint** to save your design
- Upload an Excel file with columns: `Name` (or `Student Name`) and `Email`
- Optionally enable email delivery
- Click **Generate & Send**

### 4. Verify Certificates
Anyone can verify a certificate at `/verify` by entering the certificate ID or scanning the QR code.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/login` | Rate-limited | Admin login |
| `POST` | `/api/logout` | No | Clear auth cookie |
| `POST` | `/api/save-template` | JWT | Save certificate template design |
| `POST` | `/api/generate-bulk` | JWT | Generate certificates from Excel |
| `GET` | `/api/verify/:uuid` | Public | Verify a certificate |
| `GET` | `/api/templates` | JWT | List all templates |
| `DELETE` | `/api/templates/:id` | JWT | Delete a template |
| `GET` | `/api/certificates` | JWT | List certificates |
| `GET` | `/api/stats` | JWT | Dashboard statistics |
| `GET` | `/api/certificates/:uuid/download` | JWT | Download certificate PNG |

---

## Deployment

See [AZURE_DEPLOY.md](AZURE_DEPLOY.md) for a complete Azure deployment guide covering:
- Azure App Service (Node.js backend)
- Azure Static Web Apps (React frontend)
- Azure Database for MySQL Flexible Server

### Production Build

```bash
# Build the frontend (outputs to server/public/)
cd client
npm run build

# Start the production server
cd ../server
NODE_ENV=production node index.js
```

In production, the Express server serves both the API and the React SPA from `server/public/`.

---

## Excel File Format

The Excel file for bulk generation should have the following columns:

| Name | Email |
|------|-------|
| Juan Dela Cruz | juan@email.com |
| Maria Santos | maria@email.com |

Accepted column headers: `Name`, `name`, `Student Name` for the name field; `Email`, `email` for the email field. The email column is optional (needed only if sending emails).

---

## Screenshots

> _Coming soon — design your first certificate to see the magic!_

---

## License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.

---

## Author

Developed by **Raver Miradora** — a personal project built for an HRMO employee to automate certificate generation and verification workflows.

---

<p align="center">
  <sub>Built with ❤️ using React, Node.js, and a lot of canvas magic</sub>
</p>
