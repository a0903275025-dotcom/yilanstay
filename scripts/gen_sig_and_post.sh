#!/bin/bash
# scripts/gen_sig_and_post.sh
# 用法：先設定環境變數 WEBAPP_URL 與 LINE_CHANNEL_SECRET，然後執行此腳本
# 會產生 X-Line-Signature 並以 curl 發送一個模擬 postback 事件

if [ -z "$WEBAPP_URL" ]; then
  echo "請先設定環境變數 WEBAPP_URL"
  exit 1
fi
if [ -z "$LINE_CHANNEL_SECRET" ]; then
  echo "請先設定環境變數 LINE_CHANNEL_SECRET"
  exit 1
fi

BODY='{"events":[{"type":"postback","postback":{"data":"{\"action\":\"confirm_paid\",\"orderId\":\"OID-1234\"}"}, "source":{"userId":"U_TEST_VENDOR"}}]}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$LINE_CHANNEL_SECRET" -binary | openssl base64)

echo "POSTing to $WEBAPP_URL"
echo "Signature: $SIG"

curl -X POST "$WEBAPP_URL" \
  -H 'Content-Type: application/json' \
  -H "X-Line-Signature: $SIG" \
  -d "$BODY"
