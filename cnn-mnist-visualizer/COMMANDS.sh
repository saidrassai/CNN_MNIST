#!/bin/bash
# CNN MNIST Visualizer - Common Commands Reference

# ============================================================================
# 🚀 QUICK START (Run these first)
# ============================================================================

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Copy models from MNIST-CNN
echo "📤 Copying models..."
npm run copy-models

# Start development server
echo "🚀 Starting development server..."
npm run dev

# ============================================================================
# 🛠️ DEVELOPMENT COMMANDS
# ============================================================================

# Start dev server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Code formatting
npm run format

# ============================================================================
# 🏗️ BUILD & DEPLOYMENT
# ============================================================================

# Build for production
npm run build

# Start production server (after build)
npm run start

# ============================================================================
# 🧪 TESTING COMMANDS
# ============================================================================

# Type check
npm run type-check

# Run production build locally
npm run build && npm run start

# ============================================================================
# 🧹 CLEANUP COMMANDS
# ============================================================================

# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Next.js cache
rm -rf .next

# Clear TypeScript cache
find . -type d -name "*.tsbuildinfo" -exec rm -rf {} +

# ============================================================================
# 📋 USEFUL ONE-LINERS
# ============================================================================

# Check if models are copied
ls -la public/models/

# Count files in project
find . -type f -not -path "*/node_modules/*" -not -path "*/.next/*" | wc -l

# Get project size (excluding dependencies)
du -sh . --exclude=node_modules --exclude=.next

# Show git status
git status

# View local IP address (for network testing)
ipconfig getifaddr en0  # macOS
hostname -I            # Linux
ipconfig                # Windows

# ============================================================================
# 🌐 DEPLOYMENT
# ============================================================================

# Deploy to Vercel (requires vercel-cli)
vercel

# Build for production and preview
npm run build && npm run start

# Check bundle size
npm run build
npx next-bundle-analyzer

# ============================================================================
# 🐛 DEBUGGING
# ============================================================================

# Run with debug logging
DEBUG=* npm run dev

# Run Node with more memory
export NODE_OPTIONS=--max-old-space-size=4096
npm run build

# Profile TypeScript compilation
tsc --diagnostics --noEmit

# ============================================================================
# 📦 PACKAGE MANAGEMENT
# ============================================================================

# Check outdated packages
npm outdated

# Update all packages
npm update

# Install a new package
npm install package-name

# Install a dev dependency
npm install --save-dev package-name

# Remove a package
npm uninstall package-name

# ============================================================================
# 🔍 CODE QUALITY
# ============================================================================

# Format code with Prettier
npm run format

# Check linting
npm run lint

# Type check
npm run type-check

# Check all (format, lint, type-check)
npm run format && npm run lint && npm run type-check

# ============================================================================
# 📊 MONITORING & LOGS
# ============================================================================

# View npm logs
npm logs

# Check npm version
npm --version
node --version

# View installed packages (tree)
npm list

# ============================================================================
# 🚀 ADVANCED
# ============================================================================

# Start dev server on custom port
npm run dev -- -p 3001

# Generate TypeScript declaration files
tsc --declaration --emitDeclarationOnly

# Run git commands
git init                          # Initialize repo
git add .                         # Stage all files
git commit -m "message"           # Commit changes
git push origin main              # Push to GitHub
git log --oneline                 # View commit history

# ============================================================================
# 🏁 PRODUCTION WORKFLOW
# ============================================================================

# 1. Prepare code
npm run format
npm run lint
npm run type-check

# 2. Build
npm run build

# 3. Test build locally
npm run start

# 4. Deploy
git add .
git commit -m "Production: [description]"
git push origin main

# ============================================================================
# 📝 NOTES
# ============================================================================

# - Add models to: public/models/epoch_0/ through public/models/epoch_44/
# - Each epoch folder must contain: model.json and weights.bin
# - Environment variables in: .env.local
# - Configuration files: package.json, tsconfig.json, next.config.js
# - Documentation: README.md, SETUP.md, QUICK_START.md
#
# For troubleshooting, see SETUP.md section "Troubleshooting"
# For detailed setup, see SETUP.md for complete installation guide

# ============================================================================
# ⏱️ COMMON EXECUTION TIMES (estimate)
# ============================================================================

# npm install                       ~30-60 seconds
# npm run copy-models               ~5-10 seconds (45 epochs × 8-9MB each)
# npm run dev (startup)             ~5-10 seconds
# npm run type-check                ~10-15 seconds
# npm run lint                      ~5-10 seconds
# npm run build                     ~20-40 seconds
# npm run start (production)        ~3-5 seconds
# npm run format                    ~5-10 seconds

# ============================================================================
# ✅ VERIFICATION CHECKLIST
# ============================================================================

# Run this to verify setup:

echo "Checking Node.js version..."
node --version

echo "Checking npm version..."
npm --version

echo "Checking project structure..."
ls -la app/
ls -la lib/
ls -la types/
ls -la public/

echo "Checking configuration files..."
test -f package.json && echo "✓ package.json"
test -f tsconfig.json && echo "✓ tsconfig.json"
test -f next.config.js && echo "✓ next.config.js"
test -f tailwind.config.ts && echo "✓ tailwind.config.ts"

echo "Checking models..."
ls -la public/models/ | wc -l

echo "✅ Verification complete!"

# ============================================================================
