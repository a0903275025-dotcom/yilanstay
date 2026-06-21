#!/bin/bash
# scripts/test_curl.sh
# 範例：直接用 curl 測試各路徑
# 設定： export WEBAPP_URL='https://...' ; export LINE_CHANNEL_SECRET='...'

if [ -z "$WEBAPP_URL" ]; then
  echo "請先設定 WEBAPP_URL"
  exit 1
fi

# AI route
curl -X POST "$WEBAPP_URL" -H 'Content-Type: application/json' -d '{"message":"/ai 測試 AI 功能","userId":"test-user","requestId":"r-ai-1"}'

echo "\n\n"

# payment route
curl -X POST "$WEBAPP_URL" -H 'Content-Type: application/json' -d '{"accountLast5":"12345","customerPhone":"0912345678","totalAmount":1000,"merchantPhone":"0912345678","orderId":"OID-TEST-1"}'

echo "\n\n"

# LINE postback (use gen_sig_and_post.sh or generate signature manually)
if [ -z "$LINE_CHANNEL_SECRET" ]; then
  echo "LINE_CHANNEL_SECRET 未設定，跳過 LINE postback 測試"
else
  ./scripts/gen_sig_and_post.sh
fi
