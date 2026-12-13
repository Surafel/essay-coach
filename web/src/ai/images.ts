export interface PreparedImage {
  /** Base64 JPEG without the data: prefix, ready for the Claude API. */
  data: string;
  mediaType: "image/jpeg";
  /** Object URL for showing a thumbnail; revoke when done. */
  previewUrl: string;
  name: string;
  /** The original photo, kept at full resolution for on-device text recognition. */
  file: Blob;
}

/** Claude downsizes anything larger, so bigger images only cost upload time. */
const MAX_EDGE = 1568;

/**
 * Decodes a photo (respecting the camera's rotation), shrinks it so the long edge is at most 1568px,
 * and re-encodes it as JPEG. Phone photos are often 4000px+ and several MB; this keeps uploads small.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(
      `Couldn't open "${file.name}". Try a JPEG or PNG photo (on iPhone: Settings → Camera → Formats → Most Compatible).`,
    );
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // flatten transparent PNGs onto white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't process the photo."))), "image/jpeg", 0.88),
  );
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Couldn't read the photo."));
    reader.readAsDataURL(blob);
  });
  return { data, mediaType: "image/jpeg", previewUrl: URL.createObjectURL(blob), name: file.name, file };
}
