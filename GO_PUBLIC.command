#!/bin/bash
# Echo public link for this computer.
# Keeps the app and your saved songs on this computer and gives an https link
# that works on any network (mobile data, office Wi-Fi, other cities).
# Keep this window open. Close it to stop the public link.
cd "$(dirname "$0")" || exit 1

CF=".tools/cloudflared"

if ! curl -s -o /dev/null --max-time 2 http://localhost:3001/api/health; then
  if [ ! -f dist/index.html ]; then
    echo "Building Echo..."
    npm run build || exit 1
  fi
  echo "Starting Echo server..."
  nohup node server.mjs > echo-server.log 2>&1 &
  sleep 2
fi

if [ ! -x "$CF" ]; then
  echo "Downloading the tunnel tool (one time)..."
  mkdir -p .tools
  curl -sSL -o .tools/cf.tgz https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-arm64.tgz || exit 1
  tar -xzf .tools/cf.tgz -C .tools || exit 1
  rm -f .tools/cf.tgz .tools/._cloudflared
  chmod +x "$CF"
fi

echo ""
echo "Echo is starting. Wait for the https://....trycloudflare.com link below."
echo "Open that link on any phone or laptop, on any network."
echo "Keep this window open. The link stops when you close it."
echo ""
exec "$CF" tunnel --url http://localhost:3001 --no-autoupdate
