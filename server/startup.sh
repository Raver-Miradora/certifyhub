#!/bin/bash
# Azure App Service custom startup script
# Installs native dependencies required by node-canvas

echo "Installing system dependencies for node-canvas..."
apt-get update -qq && apt-get install -y -qq \
  build-essential \
  libcairo2-dev \
  libjpeg-dev \
  libpango1.0-dev \
  libgif-dev \
  librsvg2-dev \
  pkg-config \
  python3 \
  2>/dev/null

# Create required directories
mkdir -p /home/site/wwwroot/generated_certs
mkdir -p /home/site/wwwroot/uploads

# Rebuild native modules for the target platform
cd /home/site/wwwroot
npm rebuild canvas 2>/dev/null || npm install canvas --build-from-source 2>/dev/null

echo "Starting CertifyHub server..."
node index.js
