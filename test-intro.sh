#!/bin/bash
# Test script for adventure intro generation
# Usage: ./test-intro.sh

echo "======================================"
echo "Adventure API Intro Generation Test"
echo "======================================"
echo

echo "Generating new adventure..."
curl -s http://localhost:3000/api/adventures/new -o /tmp/adventure-test-result.json

if [ $? -ne 0 ]; then
  echo "ERROR: Failed to connect to API"
  exit 1
fi

echo
echo "=== GAME TITLE ==="
jq -r '.title' /tmp/adventure-test-result.json
echo

echo "=== INTRO ($( jq -r '.intro | split(" ") | length' /tmp/adventure-test-result.json) words) ==="
jq -r '.intro' /tmp/adventure-test-result.json
echo

echo "=== SCENE 1 (First 100 chars) ==="
jq -r '.scenes.scene1.description[:100] + "..."' /tmp/adventure-test-result.json
echo

echo "=== VALIDATION CHECKS ==="
echo -n "✓ Intro is different from Scene1: "
if [ "$(jq -r '.intro[:50]' /tmp/adventure-test-result.json)" != "$(jq -r '.scenes.scene1.description[:50]' /tmp/adventure-test-result.json)" ]; then
  echo "PASS"
else
  echo "FAIL - Intros are identical!"
fi

echo -n "✓ Intro avoids location details: "
if jq -r '.intro' /tmp/adventure-test-result.json | grep -qiE 'forest|tree|clearing|path|entrance|edge of|find yourself at'; then
  echo "FAIL - Contains location descriptions"
else
  echo "PASS"
fi

echo -n "✓ Intro focuses on quest: "
if jq -r '.intro' /tmp/adventure-test-result.json | grep -qiE 'quest|mission|goal|achieve|recover|defeat|restore|claim'; then
  echo "PASS"
else
  echo "FAIL - Doesn't focus on quest"
fi

echo
echo "Full adventure saved to: /tmp/adventure-test-result.json"
