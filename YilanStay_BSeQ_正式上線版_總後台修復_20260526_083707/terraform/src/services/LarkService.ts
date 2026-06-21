/**
 * 宜蘭之星 2.0 - 飛書 (Lark) 自定義機器人通訊服務
 * 負責將平台動態即時推送到統帥的飛書戰情室。
 */

interface LarkMessageCard {
  title: string;
  elements: { tag: string; text?: string; content?: string; lines?: string[] }[];
  color?: 'blue' | 'red' | 'green' | 'orange' | 'indigo';
}

export const sendLarkMessage = async (webhookUrl: string, card: LarkMessageCard) => {
  if (!webhookUrl) return;

  const payload = {
    msg_type: 'interactive',
    card: {
      header: {
        title: {
          tag: 'plain_text',
          content: `🚀 ${card.title}`,
        },
        template: card.color || 'blue',
      },
      elements: card.elements.map(el => {
        if (el.tag === 'hr') return { tag: 'hr' };
        if (el.tag === 'div') return {
          tag: 'div',
          text: {
            tag: 'lark_md',
            content: el.content || '',
          },
        };
        return {
          tag: 'div',
          text: {
            tag: 'plain_text',
            content: el.text || '',
          },
        };
      }),
    },
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Lark notification failed:', error);
    return null;
  }
};

/**
 * 快捷戰報範本
 */
export const LarkTemplates = {
  // 新訂單提醒
  newBooking: (data: { bnbName: string; amount: number; guest: string }) => ({
    title: '全境戰報：新預訂產生！',
    color: 'green' as const,
    elements: [
      { tag: 'div', content: `**民宿名稱**：${data.bnbName}` },
      { tag: 'div', content: `**成交金額**：NT$ ${data.amount.toLocaleString()}` },
      { tag: 'div', content: `**旅客姓名**：${data.guest}` },
      { tag: 'hr' },
      { tag: 'div', content: '*請進入「總部後台」查看詳細訂單細節。*' },
    ],
  }),

  // 安全警報 (AI 巡邏)
  securityAlert: (data: { bnbName: string; message: string }) => ({
    title: '全境警告：偵測到價差異動！',
    color: 'red' as const,
    elements: [
      { tag: 'div', content: `**預警目標**：${data.bnbName}` },
      { tag: 'div', content: `**警報內容**：${data.message}` },
      { tag: 'hr' },
      { tag: 'div', content: '**AI Sentinel 已自動啟動保護機制。**' },
    ],
  }),

  // 系統啟動通知
  systemReady: () => ({
    title: '宜蘭之星 2.0 系統聯連成功',
    color: 'blue' as const,
    elements: [
      { tag: 'div', content: '報告統帥！飛書戰情室對接成功，即時戰報系統已就緒。' },
    ],
  }),
};
