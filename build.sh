#!/bin/bash

set -e

echo "=========================================="
echo "  Rust Knowledge Graph - Build Script"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    echo "Please install Node.js and npm first: https://nodejs.org/"
    exit 1
fi

echo -e "${YELLOW}Step 1/4: Installing dependencies...${NC}"
npm install

echo ""
echo -e "${YELLOW}Step 2/4: Running linter...${NC}"
npm run lint

echo ""
echo -e "${YELLOW}Step 3/4: Compiling TypeScript...${NC}"
npm run compile

echo ""
echo -e "${YELLOW}Step 4/4: Packaging extension...${NC}"

# Use npx to run vsce from the local dev dependency
npx vsce package --allow-missing-repository

echo ""
echo -e "${GREEN}=========================================="
echo "  Build Complete!"
echo "==========================================${NC}"
echo ""

# Find the generated .vsix file
VSIX_FILE=$(ls -t *.vsix 2>/dev/null | head -n 1)

if [ -n "$VSIX_FILE" ]; then
    echo -e "Generated: ${GREEN}${VSIX_FILE}${NC}"
    echo ""
    echo "To install the extension, run one of these commands:"
    echo ""
    echo -e "  ${YELLOW}Option 1: Using VS Code CLI${NC}"
    echo "  code --install-extension ${VSIX_FILE}"
    echo ""
    echo -e "  ${YELLOW}Option 2: Manual installation${NC}"
    echo "  1. Open VS Code"
    echo "  2. Go to Extensions (Cmd+Shift+X / Ctrl+Shift+X)"
    echo "  3. Click '...' menu → 'Install from VSIX...'"
    echo "  4. Select: ${VSIX_FILE}"
    echo ""
else
    echo -e "${RED}Warning: No .vsix file found${NC}"
fi
