import { useEffect, useMemo, useState } from "react";
import { uploadImage } from "./uploadImage";
import { db } from "./firebase";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  getDoc,
} from "firebase/firestore";

/**
 * 📦 Photo Schema（統一 production 版本）
 */
type Photo = {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  isCover: boolean;
  order: number;
  createdAt: number;
};

type Bandb = {
  id: string;
  name?: string;
  photos?: (Photo | string)[];
};

export default function MediaEngine() {
  const [bandbs, setBandbs] = useState<Bandb[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔥 Firestore 即時同步
  useEffect(() => {
    return onSnapshot(collection(db, "bandbs"), (snap) => {
      setBandbs(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as any),
        })),
      );
    });
  }, []);

  const selected = useMemo(
    () => bandbs.find((b) => b.id === selectedId),
    [bandbs, selectedId],
  );

  /**
   * 🧠 統一 schema（string → object）
   */
  const photos: Photo[] = useMemo(() => {
    return (selected?.photos || []).map((p: any) =>
      typeof p === "string"
        ? {
            url: p,
            isCover: false,
            order: Date.now(),
            createdAt: Date.now(),
          }
        : {
            ...p,
            isCover: p.isCover ?? false,
            order: p.order ?? Date.now(),
            createdAt: p.createdAt ?? Date.now(),
          },
    );
  }, [selected]);

  /**
   * 📤 上傳（Cloudinary）
   */
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;

    setLoading(true);

    try {
      const res = await uploadImage(file);

      const newPhoto: Photo = {
        url: res.url,
        publicId: res.publicId,
        width: res.width,
        height: res.height,
        isCover: photos.length === 0,
        order: Date.now(),
        createdAt: Date.now(),
      };

      const ref = doc(db, "bandbs", selectedId);

      // ✔ 用最新 Firestore data（避免覆蓋）
      const snap = await getDoc(ref);
      const old = snap.exists() ? snap.data().photos || [] : [];

      await updateDoc(ref, {
        photos: [...old, newPhoto],
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * ⭐ 設封面
   */
  const setCover = async (url: string) => {
    if (!selectedId) return;

    const ref = doc(db, "bandbs", selectedId);

    const updated = photos.map((p) => ({
      ...p,
      isCover: p.url === url,
    }));

    await updateDoc(ref, { photos: updated });
  };

  /**
   * ⬆ 排序（移到第一張）
   */
  const moveTop = async (url: string) => {
    if (!selectedId) return;

    const ref = doc(db, "bandbs", selectedId);

    const list = [...photos];

    const target = list.find((p) => p.url === url);
    const others = list.filter((p) => p.url !== url);

    if (!target) return;

    const updated: Photo[] = [
      { ...target, order: 0 },
      ...others.map((p, i) => ({
        ...p,
        order: i + 1,
      })),
    ];

    await updateDoc(ref, { photos: updated });
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>📸 Media SaaS v5（Production Stable）</h2>

      {/* 選民宿 */}
      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
      >
        <option value="">選擇民宿</option>
        {bandbs.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name || b.id}
          </option>
        ))}
      </select>

      {/* 上傳 */}
      {selectedId && (
        <div style={{ margin: 10 }}>
          <input type="file" accept="image/*" onChange={handleUpload} />
          {loading && <p>上傳中...</p>}
        </div>
      )}

      {/* 圖片牆 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {photos
          .sort((a, b) => a.order - b.order)
          .map((p) => (
            <div key={p.url} style={{ position: "relative" }}>
              <img
                src={p.url}
                width={180}
                style={{
                  borderRadius: 8,
                  border: p.isCover ? "3px solid gold" : "none",
                }}
              />

              <button onClick={() => setCover(p.url)}>⭐</button>
              <button onClick={() => moveTop(p.url)}>⬆</button>
            </div>
          ))}
      </div>
    </div>
  );
}
