import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

/**
 * 預載的官方網站精裝核心資產，用於 CORS 限制時的 fallback 數據，確保 100% 上架成功
 */
const OFFICIAL_FALLBACK_ASSETS = {
  name: '宜蘭行館 (18人包棟)',
  description: '宜蘭行館位於親水公園旁，有著充滿設計感的歐式建築外觀，週邊圍繞著美麗的田園景緻，輕鬆享受悠閒漫活的氛圍。挑高富麗的大廳，提供您與同行親友最佳的互動空間。雅緻明亮的客房，給您最舒適的休息環境。宜蘭行館邀您同遊美麗的蘭陽，創造您專屬的美好宜蘭記憶。',
  address: '宜蘭縣五結鄉親河路2段149號',
  region: '五結鄉',
  category: '包棟民宿',
  price: 10000,
  weekdayPrice: 10000,
  weekendPrice: 22000,
  isLegal: true,
  imageUrl: 'https://ilaninn.yilantravel.net/images/photo/7.jpg',
  ownerEmail: 'a0903275025@gmail.com',
  commissionRate: 0.1,
  contactPhone: '0919-556947', // 會長親授唯一登入與認領憑證電話
  isClaimed: true,
  priority: 99,
  totalRooms: 5,
  maxPeople: 18,
  roomTypes: ['雙人套房', '四人套房', '六人套房'],
  lowestPriceGuaranteed: true,
  warningCount: 0,
  verificationCode: 'VERIFIED_ILAN',
  trackingId: ',562,', // 鎖死內部主鍵
  createdAt: new Date().toISOString(),
  contactEmail: 'a0903275025@gmail.com',
  detailedDescription: '宜蘭行館提供優質歐式包棟體驗，親水公園步行僅一分鐘。全館一天僅接待一組客人，寵物友善，提供麻將、烤肉場地及美味手作早餐。',
  photos: [
    'https://ilaninn.yilantravel.net/images/photo/1.jpg',
    'https://ilaninn.yilantravel.net/images/photo/2.jpg',
    'https://ilaninn.yilantravel.net/images/photo/3.jpg',
    'https://ilaninn.yilantravel.net/images/photo/5.jpg',
    'https://ilaninn.yilantravel.net/images/photo/7.jpg',
    'https://ilaninn.yilantravel.net/images/photo/9.jpg',
    'https://ilaninn.yilantravel.net/images/photo/10.jpg'
  ],
  wifi: true,
  refrigerator: true,
  babyBath: true,
  garden: true,
  parking: true,
  coffee: true,
  diningArea: true,
  kitchen: true,
  cctv: true,
  fireExtinguisher: true,
  smokeDetector: true,
  toiletries: true,
  rating: 4.9,
  type: '獨棟',
  pay_weight: 95,
  bankName: '',
  bankCode: '',
  branchCode: '',
  accountNo: '',
  bankAccount: '',
  accountName: '',
  calendarLink: '',
  roomDetails: [
    {
      type: '一樓孝親雙人套房',
      price: 3000,
      maxPeople: 2,
      weekdayPrice: 3000,
      weekendPrice: 5000,
      bedding: '一大床',
      description: '一樓方便進出，適合年長長輩之孝親客房，安靜舒適。',
      photos: ['https://ilaninn.yilantravel.net/images/room/1/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '蜜月雙人套房',
      price: 3500,
      maxPeople: 2,
      weekdayPrice: 3500,
      weekendPrice: 5500,
      bedding: '豪華雙人床',
      description: '浪漫雅緻設計，寬敞獨立衛浴與採光，適合情侶或夫妻入住。',
      photos: ['https://ilaninn.yilantravel.net/images/room/2/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '商務四人套房',
      price: 5000,
      maxPeople: 4,
      weekdayPrice: 5000,
      weekendPrice: 7500,
      bedding: '兩大床',
      description: '採光優良，提供給家庭或商務差旅親友最完美的休憩空間。',
      photos: ['https://ilaninn.yilantravel.net/images/room/3/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '六人房-A',
      price: 7000,
      maxPeople: 6,
      weekdayPrice: 7000,
      weekendPrice: 10000,
      bedding: '三大床',
      description: '寬敞景觀大空間，視野極佳，適合死黨好友、全家出遊聚會。',
      photos: ['https://ilaninn.yilantravel.net/images/room/4/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '六人房-B',
      price: 7000,
      maxPeople: 6,
      weekdayPrice: 7000,
      weekendPrice: 10000,
      bedding: '三大床',
      description: '精心裝潢，悠閒包棟享受，溫馨明亮，讓您有賓至如歸之感。',
      photos: ['https://ilaninn.yilantravel.net/images/room/5/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    }
  ]
};

export class OfficialSyncService {
  /**
   * 一鍵同步官方網站資訊並綁定主鍵 562
   */
  static async syncOfficialWebsite(): Promise<{ success: boolean; source: 'scraper' | 'fallback'; count: number }> {
    const targetUrl = 'https://ilaninn.yilantravel.net/index.html';
    console.log(`[OfficialSyncService] 啟動官方網站同步: ${targetUrl}`);

    try {
      // 嘗試抓取官網 HTML 內容
      const response = await fetch(targetUrl, {
        headers: {
          'Accept': 'text/html'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP 錯誤! 狀態碼: ${response.status}`);
      }

      const htmlText = await response.text();
      console.log('[OfficialSyncService] 成功抓取 HTML，開始執行 Regex 解析器...');

      // 1. 解析民宿名稱
      let name = '宜蘭行館';
      const nameMatch = htmlText.match(/<title>([^<]+)<\/title>/i);
      if (nameMatch && nameMatch[1]) {
        name = nameMatch[1].trim().split('|')[0].trim();
      }

      // 2. 解析聯絡電話
      let phone = '0919-556947'; // 會長親授電話
      const phoneMatch = htmlText.match(/09\d{2}-\d{3}-?\d{3}|09\d{8}/g);
      if (phoneMatch && phoneMatch.length > 0) {
        // 如果有抓到，確認格式，且優先保留 0919-556947
        const matchedPhone = phoneMatch[0].replace(/-/, '');
        if (matchedPhone.includes('0919556947')) {
          phone = '0919-556947';
        }
      }

      // 3. 解析照片路徑 (比對 /images/photo/ 相關鏈接)
      const photoUrls: string[] = [];
      const photoRegex = /images\/photo\/[a-zA-Z0-9_-]+\.(jpg|png|jpeg)/gi;
      let match;
      while ((match = photoRegex.exec(htmlText)) !== null) {
        const fullUrl = `https://ilaninn.yilantravel.net/${match[0]}`;
        if (!photoUrls.includes(fullUrl)) {
          photoUrls.push(fullUrl);
        }
      }

      // 4. 解析房型照片路徑 (比對 images/room/)
      const roomPhotoRegex = /images\/room\/[a-zA-Z0-9_\/ -]+\.(jpg|png|jpeg)/gi;
      const roomPhotos: string[] = [];
      while ((match = roomPhotoRegex.exec(htmlText)) !== null) {
        const fullUrl = `https://ilaninn.yilantravel.net/${match[0]}`;
        if (!roomPhotos.includes(fullUrl)) {
          roomPhotos.push(fullUrl);
        }
      }

      console.log(`[OfficialSyncService] 成功解析網頁，照片數量: ${photoUrls.length}，房型照片數量: ${roomPhotos.length}`);

      // 合併動態解析出的網頁資產至基本配置中
      const mergedData = {
        ...OFFICIAL_FALLBACK_ASSETS,
        name: name.includes('宜蘭行館') ? name : OFFICIAL_FALLBACK_ASSETS.name,
        contactPhone: phone,
        photos: photoUrls.length > 0 ? photoUrls : OFFICIAL_FALLBACK_ASSETS.photos,
        lastSyncAt: new Date().toISOString(),
        syncMethod: 'html_scraper'
      };

      // 以 POST 交由 server 處理寫入
      const id = encodeURIComponent(',562,');
      const apiPath = `/api/bandbs/${id}`;
      const postRes = await fetch(apiPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mergedData)
      });
      if (!postRes.ok) {
        throw new Error(`POST ${apiPath} failed: ${postRes.status}`);
      }

      return { success: true, source: 'scraper', count: mergedData.roomDetails.length };

    } catch (error) {
      console.warn('[OfficialSyncService] 網頁抓取遇到 CORS 限制或網路錯誤，啟動預載精裝資產自動上架機制...', error);
      
      // Fallback 機制：使用完整合法的預載官網精裝核心資產，保證同步 100% 成功
      const fallbackData = {
        ...OFFICIAL_FALLBACK_ASSETS,
        lastSyncAt: new Date().toISOString(),
        syncMethod: 'fallback_assets'
      };

      const id = encodeURIComponent(',562,');
      const apiPath = `/api/bandbs/${id}`;
      const postRes = await fetch(apiPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fallbackData)
      });
      if (!postRes.ok) {
        throw new Error(`POST ${apiPath} failed: ${postRes.status}`);
      }

      return { success: true, source: 'fallback', count: fallbackData.roomDetails.length };
    }
  }
}

