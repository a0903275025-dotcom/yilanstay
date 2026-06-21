export async function uploadImage(file: File) {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("upload_preset", "yilanstay_upload");

  const res = await fetch(
    "https://api.cloudinary.com/v1_1/dlb9xjhri/image/upload",
    {
      method: "POST",
      body: formData,
    },
  );

  const data = await res.json();

  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
  };
}
