import fs from 'fs';

const configPath = 'C:\\Users\\USER\\.config\\configstore\\firebase-tools.json';

async function main() {
  try {
    const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const accessToken = configData.tokens.access_token;

    const url = 'https://firestore.googleapis.com/v1/projects/yilabstay/databases/(default)/documents:runQuery';

    const queryPayload = {
      structuredQuery: {
        from: [{ collectionId: 'bandbs' }]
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
      console.log('回傳格式不符合預期:', results);
      return;
    }

    console.log(`總共找到 ${results.length} 筆 bandbs 資料。`);
    
    const summary = results.map(item => {
      if (!item.document) return null;
      const docId = item.document.name.split('/').pop();
      const fields = item.document.fields || {};
      
      // 提取 fields 的值，為簡化我們用 helper
      const getVal = (field) => {
        if (!field) return undefined;
        return field.stringValue || field.integerValue || field.booleanValue || JSON.stringify(field);
      };

      return {
        id: docId,
        name: getVal(fields.name),
        contactPhone: getVal(fields.contactPhone),
        ownerEmail: getVal(fields.ownerEmail),
        address: getVal(fields.address)
      };
    }).filter(Boolean);

    console.log('民宿清單:');
    summary.forEach(item => {
      console.log(`ID: ${item.id} | Name: ${item.name} | Phone: ${item.contactPhone} | Email: ${item.ownerEmail} | Address: ${item.address}`);
    });

  } catch (err) {
    console.error('執行出錯:', err);
  }
}

main();
