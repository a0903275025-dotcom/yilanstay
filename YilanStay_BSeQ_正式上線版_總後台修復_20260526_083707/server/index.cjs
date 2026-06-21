const express = require('express');
const line = require('@line/bot-sdk');
const admin = require('firebase-admin');
const path = require('path');

// =====================================================
// 宜蘭之星 2.0 - 旗艦後端引擎 (淨化版)
// 定位：資訊服務業 - 媒合平台
// 合規說明：本系統僅收取居間媒合服務費 (總房價10%)
// =====================================================

// 0. 初始化 Firebase Admin
const serviceAccount = require(path.join(__dirname, '../serviceAccountKey.json'));
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}
const db = admin.firestore();

// 1. 載入靈魂密鑰
const config = {
  channelSecret: 'c3962302edfc086a906667f1d8d27c43',
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || '請在此貼上LINE Channel Access Token'
};

const app = express();
const client = new line.Client(config);

// =====================================================
// 核心工具函數：逗號鐵律
// 格式：,ID, 確保資料庫精準對帳與分潤追蹤
// =====================================================
function formatId(rawId) {
  if (!rawId) return ',SYSTEM,';
  const cleaned = rawId.toString().replace(/,/g, '').trim();
  return `,${cleaned},`;
}

// =====================================================
// 核心工具函數：計算媒合服務費 (10%)
// 規避代收全額風險 - 僅收取居間服務費
// =====================================================
function calcServiceFee(totalPrice) {
  return Math.floor(Number(totalPrice) * 0.1);
}

// 2. 建立接收 LINE 訊息的 Webhook 接收站
app.post('/webhook', line.middleware(config), (req, res) => {
  Promise
    .all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error('[錯誤] Webhook 處理失敗:', err);
      res.status(500).end();
    });
});

// 3. 核心大腦：處理 LINE 訊息
async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return Promise.resolve(null);
  }

  const userId = event.source.userId;
  const messageText = event.message.text.trim();

  // 逗號鐵律：所有 ID 前後加逗號
  let trackedMemberId = formatId('SYSTEM');

  // 【推薦追蹤邏輯】：抓取業者推廣連結帶入的ID (格式: ID=email)
  if (messageText.startsWith('ID=')) {
    const rawId = messageText.split('=')[1];
    if (rawId) {
      // 逗號鐵律強制執行
      trackedMemberId = formatId(rawId);

      // 將推薦關係持久化至 Firestore
      await db.collection('line_users').doc(userId).set({
        lineUserId: userId,
        referrerId: trackedMemberId,          // 格式: ,ID,
        inviterId: formatId(rawId),           // 格式: ,ID,（雙重確保）
        lastInteraction: admin.firestore.FieldValue.serverTimestamp(),
        platform: 'LINE',
        note: '宜蘭之星媒合平台掃碼追蹤'
      }, { merge: true });

      console.log(`[掃碼追蹤] 新客戶進場！推薦者 ID: ${trackedMemberId}`);

      return client.replyMessage(event.replyToken, {
        type: 'text',
        text: `✅ 歡迎來到 YilanStay 宜蘭之星！\n您已成功鎖定業者推薦優惠（追蹤碼: ${trackedMemberId}）。\n\n接下來可直接詢問民宿房況，或點選下方按鈕立即支付10%預約金確認訂單。`
      });
    }
  }

  // 從 Firestore 抓取該用戶先前綁定的推薦ID
  const userDoc = await db.collection('line_users').doc(userId).get();
  if (userDoc.exists && userDoc.data().referrerId) {
    trackedMemberId = userDoc.data().referrerId;
  }

  // =====================================================
  // 產出 Flex Message：
  // 核心：支付金額鎖定為 10% (平台媒合服務費)
  // 90% 在現場支付，確保不被認定為代收全額旅費
  // =====================================================
  const flexMessage = {
    type: 'flex',
    altText: '【宜蘭之星】預約服務 - 立即支付10%媒合服務費',
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: 'https://yilanstay.台灣/images/main.jpg',
        size: 'full',
        aspectRatio: '20:13',
        aspectMode: 'cover'
      },
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#020617',
        paddingAll: '16px',
        contents: [
          {
            type: 'text',
            text: '宜蘭之星 YilanStay',
            weight: 'bold',
            size: 'xl',
            color: '#39FF14'
          },
          {
            type: 'text',
            text: '合法民宿媒合資訊服務平台',
            size: 'xs',
            color: '#888888',
            margin: 'sm'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0f172a',
        paddingAll: '16px',
        spacing: 'md',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              { type: 'text', text: '服務類型', size: 'xs', color: '#888888', flex: 2 },
              { type: 'text', text: '居間媒合資訊服務', size: 'xs', color: '#ffffff', flex: 3, align: 'end' }
            ]
          },
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              { type: 'text', text: '媒合服務費', size: 'xs', color: '#888888', flex: 2 },
              { type: 'text', text: '總房價 × 10%', size: 'xs', color: '#39FF14', flex: 3, align: 'end', weight: 'bold' }
            ]
          },
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              { type: 'text', text: '尾款方式', size: 'xs', color: '#888888', flex: 2 },
              { type: 'text', text: '現場支付 (90%)', size: 'xs', color: '#aaaaaa', flex: 3, align: 'end' }
            ]
          },
          {
            type: 'separator',
            margin: 'md'
          },
          {
            type: 'text',
            text: `追蹤碼：${trackedMemberId}`,
            size: 'xxs',
            color: '#444444',
            margin: 'md'
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#020617',
        spacing: 'sm',
        paddingAll: '16px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#39FF14',
            height: 'sm',
            action: {
              type: 'uri',
              label: '💳 立即支付10%媒合服務費',
              // 傳至支付頁，金額為 10%，並帶入追蹤 ID
              uri: `https://yilanstay.台灣/pay?deposit=10&ref=${encodeURIComponent(trackedMemberId)}`
            }
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🏠 瀏覽所有合法民宿',
              uri: 'https://yilanstay.台灣'
            }
          }
        ],
        flex: 0
      },
      styles: {
        header: { backgroundColor: '#020617' },
        body: { backgroundColor: '#0f172a' },
        footer: { backgroundColor: '#020617' }
      }
    }
  };

  return client.replyMessage(event.replyToken, flexMessage);
}

// 4. 啟動伺服器
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`[系統啟動] 宜蘭之星 2.0 旗艦引擎上線，監聽通訊埠: ${port}`);
  console.log(`[合規聲明] 本系統定位為資訊服務業，僅收取居間媒合服務費 (10%)。`);
  console.log(`[逗號鐵律] 會員ID格式: ,ID, 已強制啟動。`);
});
