import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { Photo } from "./types";

export async function saveBandbPhoto(bandbId: string, photo: Photo) {
  const ref = doc(db, "bandbs", bandbId);
  const snap = await getDoc(ref);

  const safePhoto: Photo = {
    url: photo.url,
    publicId: photo.publicId ?? "",
    width: photo.width ?? 0,
    height: photo.height ?? 0,
    isCover: photo.isCover ?? false,
    order: photo.order ?? Date.now(),
    createdAt: photo.createdAt ?? Date.now(),
  };

  if (!snap.exists()) {
    await setDoc(ref, {
      photos: [safePhoto],
    });
    return;
  }

  const data = snap.data();

  const existing = (data.photos || []).map((p: any) =>
    typeof p === "string"
      ? {
          url: p,
          isCover: false,
          order: Date.now(),
          createdAt: Date.now(),
        }
      : p,
  );

  await updateDoc(ref, {
    photos: [...existing, safePhoto],
  });
}
