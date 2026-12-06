#!/usr/bin/env bash
# Run once after cloning: bash setup.sh
# Copies the official runtime from cognizant-ai-labs/agentic-web into each site folder.
set -e

echo "Downloading official runtime from cognizant-ai-labs/agentic-web..."
git clone --depth 1 https://github.com/cognizant-ai-labs/agentic-web.git _runtime_src

SKILL=_runtime_src/skills/agentify-website
GH_EX=_runtime_src/examples/guesthouse_agentified

for site in temple guides residency transport; do
  echo "Installing runtime into $site/..."
  cp -R "$SKILL/runtime" "$site/runtime"
  cp "$GH_EX/chat-follow.js" "$site/chat-follow.js"
  mkdir -p "$site/bridge"
  cp "$GH_EX/bridge/action-bridge.html" "$site/bridge/action-bridge.html" 2>/dev/null || \
  cp "$SKILL/runtime/action-bridge.html" "$site/bridge/action-bridge.html" 2>/dev/null || \
  echo "  Note: action-bridge.html not found — check bridge/ path in official repo."
done

rm -rf _runtime_src
echo ""
echo "Done! Runtime installed in all four site folders."
echo "To test locally, run: npx serve temple --port 8080"
