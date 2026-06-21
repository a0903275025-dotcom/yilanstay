import fs from 'fs';

console.log('正在嘗試修復 index.css 的編碼問題...');

try {
  // Read the file as binary (buffer)
  const buffer = fs.readFileSync('src/index.css');
  
  let content = '';
  // Check if it's UTF-16LE (BOM: FF FE)
  if (buffer.length >= 2 && buffer[0] === 0xFF && buffer[1] === 0xFE) {
     content = buffer.toString('utf16le');
     console.log('偵測到 UTF-16LE 編碼，正在轉換為標準 UTF-8...');
  } else {
     // Otherwise try normal read
     content = fs.readFileSync('src/index.css', 'utf8');
     console.log('檔案可能已經是 UTF-8，但我們將確保沒有亂碼寫入。');
  }

  // Write it back as UTF-8
  fs.writeFileSync('src/index.css', content, 'utf8');
  console.log('✅ 修復完成！請不要關閉原本的 npm run dev，回到 Vite 應該會自動重新編譯成功。');
} catch (e) {
  console.error('修復失敗:', e);
}
