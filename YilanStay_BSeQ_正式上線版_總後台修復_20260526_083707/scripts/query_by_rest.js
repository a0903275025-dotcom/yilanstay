import fs from 'fs';

const configPath = 'C:\\Users\\USER\\.config\\configstore\\firebase-tools.json';
const COLLECTIONS = ['bandbs', 'users', 'claim_requests', 'bookings', 'leads', 'messages', 'bb_listings_legal'];

async function main() {
  try {
    const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const accessToken = configData.tokens.access_token;

    const url = 'https://firestore.googleapis.com/v1/projects/yilabstay/databases/(default)/documents:runQuery';

    const keyword = '0919-556947';
    const keywordClean = '0919556947';
    const keywordPart = '556947';

    console.log(`開始在 Firestore 所有的集合 (${COLLECTIONS.join(', ')}) 中搜尋關鍵字...`);

    for (const colName of COLLECTIONS) {
      const queryPayload = {
        structuredQuery: {
          from: [{ collectionId: colName }]
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(queryPayload)
      });

      const results = await res.json();
      if (!Array.isArray(results)) {
        console.log(`集合 ${colName} 回傳格式不符合預期:`, results);
        continue;
      }

      let matches = [];
      results.forEach(item => {
        if (item.document) {
          const docId = item.document.name.split('/').pop();
          const fields = item.document.fields || {};
          const dataStr = JSON.stringify(fields);

          if (
            dataStr.includes(keyword) || 
            dataStr.includes(keywordClean) || 
            dataStr.includes(keywordPart)
          ) {
            matches.push({
              id: docId,
              fields: fields
            });
          }
        }
      });

      if (matches.length > 0) {
        console.log(`✨ 在集合 ${colName} 中找到符合條件的結果:`, JSON.stringify(matches, null, 2));
      } else {
        console.log(`集合 ${colName} 沒有找到匹配。`);
      }
    }

    console.log('搜尋結束。');

  } catch (err) {
    console.error('查詢出錯:', err);
  }
}

main();
