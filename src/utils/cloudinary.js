// Returns an optimized Cloudinary delivery URL (auto format -> WebP/AVIF,
// auto quality, capped width). Non-Cloudinary URLs pass through unchanged.
export const cdnImg = (url, width = 800) => {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/"))
    return url;
  // Don't double-apply transforms if the URL already carries some
  const afterUpload = url.split("/image/upload/")[1] || "";
  if (/^[^/]*_/.test(afterUpload)) return url;
  return url.replace(
    "/image/upload/",
    `/image/upload/w_${width},q_auto,f_auto/`
  );
};
