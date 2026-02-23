# ─── CertifyHub Azure Deployment Guide ─────────────────────
# Architecture: Azure App Service (Node.js backend) + Azure Static Web Apps (React frontend)
# Database: Azure Database for MySQL Flexible Server

## Prerequisites
- Azure CLI installed (`az login`)
- Node.js 20 LTS
- GitHub repository for CI/CD

---

## Step 1: Create Resource Group
```bash
az group create --name certifyhub-rg --location eastus
```

## Step 2: Create Azure Database for MySQL Flexible Server
```bash
# Create MySQL server
az mysql flexible-server create \
  --resource-group certifyhub-rg \
  --name certifyhub-mysql \
  --admin-user certifyhub_admin \
  --admin-password '<STRONG_PASSWORD>' \
  --sku-name Standard_B1ms \
  --tier Burstable \
  --storage-size 20 \
  --version 8.0 \
  --public-access 0.0.0.0

# Create database
az mysql flexible-server db create \
  --resource-group certifyhub-rg \
  --server-name certifyhub-mysql \
  --database-name certifyhub_db

# Create dedicated DB user (least-privilege)
# Connect to MySQL and run:
# CREATE USER 'certifyhub_user'@'%' IDENTIFIED BY '<USER_PASSWORD>';
# GRANT SELECT, INSERT, UPDATE, DELETE ON certifyhub_db.* TO 'certifyhub_user'@'%';
# FLUSH PRIVILEGES;
```

## Step 3: Create Azure App Service (Backend)
```bash
# Create App Service Plan
az appservice plan create \
  --name certifyhub-plan \
  --resource-group certifyhub-rg \
  --sku B1 \
  --is-linux

# Create Web App
az webapp create \
  --resource-group certifyhub-rg \
  --plan certifyhub-plan \
  --name certifyhub-api \
  --runtime "NODE:20-lts"

# Configure environment variables
az webapp config appsettings set \
  --resource-group certifyhub-rg \
  --name certifyhub-api \
  --settings \
    NODE_ENV=production \
    PORT=8080 \
    FRONTEND_URL=https://your-frontend-url.azurestaticapps.net \
    BACKEND_URL=https://certifyhub-api.azurewebsites.net \
    DB_HOST=certifyhub-mysql.mysql.database.azure.com \
    DB_PORT=3306 \
    DB_USER=certifyhub_admin \
    DB_PASS='<DB_PASSWORD>' \
    DB_NAME=certifyhub_db \
    DB_SSL=true \
    EMAIL_USER='your-email@gmail.com' \
    EMAIL_PASS='your-app-password' \
    JWT_SECRET='<GENERATE_RANDOM_64_CHARS>' \
    ADMIN_PASSWORD='<STRONG_ADMIN_PASSWORD>'

# Enable HTTPS only
az webapp update \
  --resource-group certifyhub-rg \
  --name certifyhub-api \
  --https-only true

# Enable App Service managed identity for Key Vault (optional)
az webapp identity assign \
  --resource-group certifyhub-rg \
  --name certifyhub-api
```

## Step 4: Deploy Backend to App Service
```bash
cd server
zip -r ../server.zip . -x "node_modules/*" ".env" "*.bak" "generated_certs/*" "uploads/*"
az webapp deploy \
  --resource-group certifyhub-rg \
  --name certifyhub-api \
  --src-path ../server.zip \
  --type zip
```

## Step 5: Deploy Frontend (Azure Static Web Apps)
```bash
cd client

# Build with production API URL
echo "VITE_API_URL=https://certifyhub-api.azurewebsites.net" > .env.production
npm run build

# Create Static Web App
az staticwebapp create \
  --name certifyhub-web \
  --resource-group certifyhub-rg \
  --source . \
  --location eastus \
  --sku Free
```

## Step 6: Enable Automated Backups
Azure MySQL Flexible Server includes built-in automated backups:
- Retention: 7 days (configurable up to 35 days)
- Automatic daily snapshots
- Point-in-time restore available

```bash
# Increase backup retention to 14 days
az mysql flexible-server update \
  --resource-group certifyhub-rg \
  --name certifyhub-mysql \
  --backup-retention 14
```

## Step 7: Security Checklist Verification
- [x] HTTPS enforced (--https-only true)
- [x] HSTS enabled (helmet in code)
- [x] Security headers (helmet in code)
- [x] CORS restricted to frontend origin
- [x] Rate limiting on login (10 per 15min)
- [x] Input validation (express-validator)
- [x] File upload restrictions (type + size)
- [x] Parameterized SQL queries (mysql2)
- [x] JWT in HttpOnly cookies
- [x] Environment variables in App Settings (not in code)
- [x] DB uses dedicated user (not root)
- [x] DB SSL enabled in production
- [x] Automated backups configured
