// Node.js tests/test_runner.js
// 使用方法：在 shell 設定環境變數後執行 node tests/test_runner.js
// 會依序測試：AI route, payment route, LINE-postback (模擬), idempotency (重送同 payload)

const fetch = require('node-fetch');
const crypto = require('crypto');

const WEBAPP_URL = process.env.WEBAPP_URL || 'https://script.google.com/macros/s/AKfycbyvhrAfBEANVWi071b_kC6VjnfHevT91HBMHUvHMK6dyVU_9PO7wHwPjDIu6hyDG4cH/exec';
const LINE_CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET || '';

if (!WEBAPP_URL || WEBAPP_URL.includes('<PUT_YOUR_WEBAPP_URL>')) {
  console.error('請先設定環境變數 WEBAPP_URL');
  process.exit(1);
}

async function postJson(url, body, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let parsed = null;
  try { parsed = JSON.parse(text); } catch (e) {}
  return { status: res.status, text, json: parsed };
}

function makeLineSignature(secret, bodyStr) {
  if (!secret) return '';
  return crypto.createHmac('sha256', secret).update(bodyStr).digest('base64');
}

async function testAI() {
  console.log('==== Test AI route ====>');
  const payload = { message: '/ai 測試：請回覆一句簡短問候', userId: 'test-user-AI', requestId: 'ai-test-1' };
  const r = await postJson(WEBAPP_URL, payload);
  console.log('status:', r.status);
  console.log('body:', r.text);
  console.log('');
}

async function testPayment() {
  console.log('==== Test payment route ====>');
  const payload = {
    accountLast5: '12345',
    customerPhone: '0912345678',
    totalAmount: 1500,
    merchantPhone: '0912345678',
    orderId: 'OID-TEST-' + Date.now()
  };
  const r = await postJson(WEBAPP_URL, payload);
  console.log('status:', r.status);
  console.log('body:', r.text);
  console.log('');
}

async function testLinePostback() {
  console.log('==== Test LINE postback (模擬) ====>');
  const bodyObj = {
    events: [{
      type: 'postback',
      postback: { data: JSON.stringify({ action: 'confirm_paid', orderId: 'OID-1234' }) },
      source: { userId: 'U_TEST_VENDOR' }
    }]
  };
  const bodyStr = JSON.stringify(bodyObj);
  const sig = makeLineSignature(LINE_CHANNEL_SECRET, bodyStr);
  const headers = {};
  if (sig) headers['X-Line-Signature'] = sig;
  const r = await postJson(WEBAPP_URL, bodyObj, headers);
  console.log('status:', r.status);
  console.log('body:', r.text);
  console.log('');
}

async function testIdempotency() {
  console.log('==== Test Idempotency (重送同 payload) ====>');
  const payload = {
    accountLast5: '54321',
    customerPhone: '0987654321',
    totalAmount: 2000,
    merchantPhone: '0987654321',
    orderId: 'OID-IDEMP-' + Date.now()
  };
  // 第一次
  const r1 = await postJson(WEBAPP_URL, payload);
  console.log('First send status:', r1.status);
  console.log('First body:', r1.text);
  // 第二次（立即重送同 payload）
  const r2 = await postJson(WEBAPP_URL, payload);
  console.log('Second send status:', r2.status);
  console.log('Second body:', r2.text);
  console.log('');
}

async function main() {
  try {
    await testAI();
    await testPayment();
    await testLinePostback();
    await testIdempotency();
    console.log('==== 測試完成：請檢查 Apps Script logs、Spreadsheet 與 Firestore（若有）以驗證 side effects ====');
  } catch (e) {
    console.error('測試 runner 發生錯誤：', e);
  }
}

main();
