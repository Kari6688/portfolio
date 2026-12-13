/**
 * Shrink a photo before it is kept.
 *
 * A twelve-megapixel phone photo is far more than a card or a full-size
 * view will ever show. The long edge goes down to 1600px, the image is
 * turned the right way up (createImageBitmap reads the EXIF), and it is
 * saved as JPEG. The aspect ratio comes back too, so the card can hold
 * its shape before the image has loaded.
 */

const LONG_EDGE = 1600;

export type Resized = { blob: Blob; width: number; height: number };

export async function resizeImage(file: Blob): Promise<Resized> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D context");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode"))),
      "image/jpeg",
      0.85,
    ),
  );
  return { blob, width, height };
}
