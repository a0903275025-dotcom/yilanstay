import { useState } from "react";
import { uploadImage } from "./uploadImage";

export default function MediaTest() {
  const [url, setUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);

      // uploadImage 回傳 object
      const res = await uploadImage(file);

      // 只取 url
      setUrl(res.url);
    } catch (err) {
      console.error(err);
      alert("上傳失敗");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>📸 照片上傳測試</h2>

      <input type="file" accept="image/*" onChange={handleUpload} />

      {loading && <p>上傳中...</p>}

      {url && (
        <div style={{ marginTop: 20 }}>
          <p>✅ 上傳成功：</p>
          <img src={url} width={300} style={{ borderRadius: 8 }} />
          <p style={{ wordBreak: "break-all" }}>{url}</p>
        </div>
      )}
    </div>
  );
}
