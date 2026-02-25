#!/bin/bash
set -euo pipefail

# Only run in remote (Claude Code on the web) environments
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}"

# Install dependencies
npm install

# Set up .env if it doesn't exist
if [ ! -f ".env" ]; then
  cp .env.example .env
fi

# Push schema and seed database if dev.db doesn't exist
if [ ! -f "prisma/dev.db" ]; then
  npm run db:push
  npm run db:seed
fi
