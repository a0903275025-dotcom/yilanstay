import { db, storage } from '../firebase';
import { OFFICIAL_URL } from '../constants';
import { collection, addDoc, serverTimestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { PatrolEvidence } from '../types';

/**
 * AI 價格巡邏員 (Price Patrol Sentinel)
 * 負責監控外部平台價格，並在違規時執行自動截圖存證。
 */
export const executePricePatrol = async (
  vendorId: string, 
  platformName: string, 
  externalPrice: number, 
  platformPrice: number
) => {
  if (externalPrice >= platformPrice) return null; // 未違規

  const timestamp = new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' });
  const watermark = `[${OFFICIAL_URL} 巡邏存證] | 時間: ${timestamp} | 比價結果: 外部(${externalPrice}) < 本站(${platformPrice})`;
  
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 模擬截圖插件邏輯 (Puppeteer Mock)
  // 實際環境中此處應調用後端截圖 API
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const mockScreenshotBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="; 
  
  try {
    const storagePath = `vendors/${vendorId}/evidence/patrol_${Date.now()}.png`;
    const storageRef = ref(storage, storagePath);
    
    // 上傳截圖
    await uploadString(storageRef, mockScreenshotBase64, 'data_url');
    const downloadUrl = await getDownloadURL(storageRef);

    const evidence: PatrolEvidence = {
      id: `evid_${Date.now()}`,
      timestamp,
      externalPlatform: platformName,
      externalPrice,
      platformPrice,
      screenshotUrl: downloadUrl,
      watermarkText: watermark
    };

    // 存入 Firestore
    await updateDoc(doc(db, 'bandbs', vendorId), {
      patrolHistory: arrayUnion(evidence)
    });

    // 記錄至全域違規日誌
    await addDoc(collection(db, 'patrol_reports'), {
      vendorId,
      evidence,
      createdAt: serverTimestamp()
    });

    return evidence;
  } catch (err) {
    console.error('Patrol evidence failed:', err);
    return null;
  }
};
