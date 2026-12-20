/**
 * Turns a short camera clip into a few still pictures for the AI, in the
 * browser. No video is recorded or uploaded, so there is nothing to store or
 * process on the server.
 */

/** The Groq vision model accepts at most 3 images per request: one collage + two close-ups */
const COLLAGE_TILES = 9;
const CLOSE_UPS = 2;
/** Mean brightness change (0-255) below which two frames count as the same view */
const DUPLICATE_DIFF = 4;
/** Close-ups must differ by more than this, or the second one adds nothing */
const CLOSE_UP_DIFF = 8;

const FRAME_LONG_SIDE = 1600;
const ANALYSIS_WIDTH = 160;
const TILE_LONG_SIDE = 512;

export interface CapturedFrame {
  /** Seconds since recording started */
  t: number;
  blob: Blob;
  /** Variance of the Laplacian: higher means less blur */
  sharpness: number;
  /** Small grayscale copy, for comparing frames */
  gray: Uint8ClampedArray;
}

export interface ClipPictures {
  /** JPEG data URLs in send order */
  images: string[];
  /** Shown in the chat as what was sent */
  preview: string;
}

// ── Choosing frames ─────────────────────────────────────────────────────────

/** Variance of the Laplacian over a grayscale image. */
export function sharpnessOf(gray: Uint8ClampedArray, width: number, height: number): number {
  let sum = 0, sumSq = 0, n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  if (!n) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

/** Mean absolute brightness difference between two same-sized frames. */
export function differenceOf(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) total += Math.abs(a[i] - b[i]);
  return total / n;
}

/** Collapse runs of the same view into their sharpest frame, keeping time order. */
export function distinctFrames<T extends Pick<CapturedFrame, "sharpness" | "gray">>(frames: T[]): T[] {
  const kept: T[] = [];
  for (const f of frames) {
    const last = kept[kept.length - 1];
    if (!last || differenceOf(last.gray, f.gray) >= DUPLICATE_DIFF) kept.push(f);
    else if (f.sharpness > last.sharpness) kept[kept.length - 1] = f;
  }
  return kept;
}

/** Up to `tiles` frames spread evenly over the clip, the sharpest of each stretch. */
export function collageFrames<T extends Pick<CapturedFrame, "sharpness">>(distinct: T[], tiles = COLLAGE_TILES): T[] {
  if (distinct.length <= tiles) return distinct;
  const picked: T[] = [];
  for (let b = 0; b < tiles; b++) {
    const stretch = distinct.slice(Math.floor((b * distinct.length) / tiles), Math.floor(((b + 1) * distinct.length) / tiles));
    picked.push(stretch.reduce((best, f) => (f.sharpness > best.sharpness ? f : best)));
  }
  return picked;
}

/** The sharpest frames that show different views. */
export function closeUpFrames<T extends Pick<CapturedFrame, "sharpness" | "gray">>(distinct: T[], count = CLOSE_UPS): T[] {
  const picked: T[] = [];
  for (const f of [...distinct].sort((a, b) => b.sharpness - a.sharpness)) {
    if (picked.every((p) => differenceOf(p.gray, f.gray) >= CLOSE_UP_DIFF)) picked.push(f);
    if (picked.length === count) break;
  }
  return picked;
}

// ── Capturing and drawing ───────────────────────────────────────────────────

const analysisCanvas = () => {
  const c = document.createElement("canvas");
  return { canvas: c, ctx: c.getContext("2d", { willReadFrequently: true }) };
};

/** Grab the current camera image. Null until the camera has produced a picture. */
export async function captureFrame(video: HTMLVideoElement, t: number): Promise<CapturedFrame | null> {
  const { videoWidth: w, videoHeight: h } = video;
  if (!w || !h) return null;

  const scale = Math.min(1, FRAME_LONG_SIDE / Math.max(w, h));
  const full = document.createElement("canvas");
  full.width = Math.round(w * scale);
  full.height = Math.round(h * scale);
  full.getContext("2d")?.drawImage(video, 0, 0, full.width, full.height);
  const blob = await new Promise<Blob | null>((resolve) => full.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) return null;

  const { canvas, ctx } = analysisCanvas();
  if (!ctx) return null;
  canvas.width = ANALYSIS_WIDTH;
  canvas.height = Math.max(1, Math.round((h / w) * ANALYSIS_WIDTH));
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const gray = new Uint8ClampedArray(canvas.width * canvas.height);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  return { t, blob, gray, sharpness: sharpnessOf(gray, canvas.width, canvas.height) };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Numbered grid in time order, so the AI can say "tile 3" and the customer can follow. */
async function drawCollage(frames: CapturedFrame[]): Promise<string> {
  const bitmaps = await Promise.all(frames.map((f) => createImageBitmap(f.blob)));
  const first = bitmaps[0];
  const scale = TILE_LONG_SIDE / Math.max(first.width, first.height);
  const tileW = Math.round(first.width * scale);
  const tileH = Math.round(first.height * scale);
  const cols = frames.length <= 2 ? frames.length : frames.length <= 4 ? 2 : 3;
  const rows = Math.ceil(frames.length / cols);
  const gap = 4;

  const canvas = document.createElement("canvas");
  canvas.width = cols * tileW + (cols - 1) * gap;
  canvas.height = rows * tileH + (rows - 1) * gap;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const badge = Math.round(tileW * 0.11);
  bitmaps.forEach((bitmap, i) => {
    const x = (i % cols) * (tileW + gap);
    const y = Math.floor(i / cols) * (tileH + gap);
    ctx.drawImage(bitmap, x, y, tileW, tileH);
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(x, y, badge, badge);
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.round(badge * 0.7)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x + badge / 2, y + badge / 2);
    bitmap.close();
  });
  return canvas.toDataURL("image/jpeg", 0.8);
}

/**
 * Collage for what happened over time + the sharpest full-size frames for
 * reading small text. A clip that never changed view becomes one picture.
 */
export async function buildClipPictures(frames: CapturedFrame[]): Promise<ClipPictures> {
  const distinct = distinctFrames(frames);
  const closeUps = await Promise.all(closeUpFrames(distinct).map((f) => blobToDataUrl(f.blob)));
  if (distinct.length < 2) return { images: closeUps, preview: closeUps[0] };
  const collage = await drawCollage(collageFrames(distinct));
  return { images: [collage, ...closeUps], preview: collage };
}
