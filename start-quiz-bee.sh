#!/bin/bash
# ============================================================
# Quiz Bee Competition System — One-Click Start Script (Linux/Mac)
# ============================================================
# This script starts the Quiz Bee server on the local machine.
# Other devices on the same Wi-Fi/LAN can connect via:
#   http://<this-machine's-IP>:3000
#
# Usage:
#   chmod +x start-quiz-bee.sh
#   ./start-quiz-bee.sh
# ============================================================

set -e

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  Quiz Bee Competition System${NC}"
echo -e "${CYAN}  Starting Local Server...${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# Navigate to the script directory
cd "$(dirname "$0")"

# Check if node/bun is installed
if command -v bun &> /dev/null; then
    RUNNER="bun"
elif command -v node &> /dev/null; then
    RUNNER="node"
else
    echo -e "${YELLOW}Error: Neither 'bun' nor 'node' is installed.${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi

# Check if .next/standalone exists (production build)
if [ -d ".next/standalone" ]; then
    echo -e "${GREEN}Starting production server...${NC}"
    cd .next/standalone
    PORT=3000 HOSTNAME=0.0.0.0 $RUNNER server.js &
    SERVER_PID=$!
elif [ -f "package.json" ]; then
    echo -e "${YELLOW}No production build found. Starting dev server...${NC}"
    echo -e "${YELLOW}(For production use, run: bun run build first)${NC}"
    echo ""
    # Start dev server bound to 0.0.0.0
    $RUNNER run dev -- -H 0.0.0.0 &
    SERVER_PID=$!
else
    echo -e "${YELLOW}Error: Not in the Quiz Bee project directory.${NC}"
    exit 1
fi

# Wait for server to start
sleep 3

# Get the local IP address
LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || ifconfig 2>/dev/null | grep 'inet ' | grep -v 127.0.0.1 | awk '{print $2}' | head -1)

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Server is running!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
if [ -n "$LOCAL_IP" ]; then
    echo -e "  Main URL:     ${CYAN}http://${LOCAL_IP}:3000${NC}"
    echo -e "  Host Panel:   ${CYAN}http://${LOCAL_IP}:3000/#host${NC}"
    echo -e "  Moderator:    ${CYAN}http://${LOCAL_IP}:3000/#moderator${NC}"
    echo -e "  Admin:        ${CYAN}http://${LOCAL_IP}:3000/#admin${NC}"
    echo -e "  Display:      ${CYAN}http://${LOCAL_IP}:3000/#display${NC}"
else
    echo -e "  Main URL:     ${CYAN}http://localhost:3000${NC}"
    echo -e "  (Could not detect LAN IP — check your network settings)${NC}"
fi
echo ""
echo -e "  Share the Main URL with other devices on the same Wi-Fi."
echo -e "  Press ${YELLOW}Ctrl+C${NC} to stop the server."
echo ""

# Wait for the server process
wait $SERVER_PID
