import fs from "fs";

const configPath =
  process.env.FIREBASE_TOKEN_PATH ||
  "C:\\Users\\USER\\.config\\configstore\\firebase-tools.json";

function safeGet(field) {
  if (!field) return null;

  if (field.stringValue !== undefined) return field.stringValue;
  if (field.integerValue !== undefined) return Number(field.integerValue);
  if (field.booleanValue !== undefined) return field.booleanValue;

  if (field.arrayValue) {
    return (field.arrayValue.values || []).map((v) => safeGet(v));
  }

  if (field.mapValue) {
    const obj = {};
    const fields = field.mapValue.fields || {};
    Object.keys(fields).forEach((k) => {
      obj[k] = safeGet(fields[k]);
    });
    return obj;
  }

  return null;
}

async function main() {
  try {
    const configData = JSON.parse(fs.readFileSync(configPath, "utf8"));
    const accessToken = configData.tokens.access_token;

    const url =
      "https://firestore.googleapis.com/v1/projects/yilabstay/databases/(default)/documents:runQuery";

    const queryPayload = {
      structuredQuery: {
        from: [{ collectionId: "bandbs" }],
        limit: 50,
      },
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(queryPayload),
    });

    const results = await res.json();

    if (!Array.isArray(results)) {
      console.log("回傳格式錯誤:", results);
      return;
    }

    const docs = results.map((r) => r?.document).filter(Boolean);

    console.log(`總共找到 ${docs.length} 筆 bandbs 資料。`);

    const summary = docs.map((doc) => {
      const docId = doc.name.split("/").pop();
      const fields = doc.fields || {};

      return {
        id: docId,
        name: safeGet(fields.name),
        contactPhone: safeGet(fields.contactPhone),
        ownerEmail: safeGet(fields.ownerEmail),
        address: safeGet(fields.address),
      };
    });

    console.log("\n民宿清單:");
    summary.forEach((item) => {
      console.log(
        `ID: ${item.id} | Name: ${item.name} | Phone: ${item.contactPhone} | Email: ${item.ownerEmail} | Address: ${item.address}`,
      );
    });
  } catch (err) {
    console.error("執行出錯:", err);
  }
}

main();
