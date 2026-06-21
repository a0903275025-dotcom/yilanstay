export function getCoverPhoto(photos?: any[]) {
  if (!photos || photos.length === 0) return "";

  const cover = photos.find((p) => p.isCover);
  if (cover) return cover.url;

  return photos[0]?.url || "";
}
