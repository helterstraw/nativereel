export const MAX_VIDEO_BYTES = 1024 * 1024 * 1024;
export const MAX_VIDEO_DURATION_MS = 10 * 60 * 1000;
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/mov"];

export type ShopifyVideoSource = {
  url: string;
  mimeType?: string | null;
  format?: string | null;
  height?: number | null;
  width?: number | null;
};

export type ShopifyVideoNode = {
  id: string;
  alt?: string | null;
  filename?: string | null;
  duration?: number | null;
  fileStatus?: string | null;
  preview?: { image?: { url?: string | null } | null } | null;
  originalSource?: ShopifyVideoSource | null;
  sources?: ShopifyVideoSource[] | null;
};

export function pickPlaybackUrls(video: ShopifyVideoNode): {
  hlsUrl: string | null;
  mp4Url: string | null;
  posterUrl: string | null;
} {
  const sources = video.sources || [];
  const hls =
    sources.find((source) =>
      (source.mimeType || source.format || source.url).toLowerCase().includes("m3u8"),
    ) ||
    sources.find((source) =>
      (source.mimeType || "").toLowerCase().includes("mpegurl"),
    );
  const mp4 =
    sources.find((source) => (source.mimeType || "").includes("mp4")) ||
    sources.find((source) => source.url.endsWith(".mp4")) ||
    video.originalSource;
  return {
    hlsUrl: hls?.url || null,
    mp4Url: mp4?.url || null,
    posterUrl: video.preview?.image?.url || null,
  };
}

export function validateUploadFile(file: { name: string; type: string; size: number }): string | null {
  const lower = file.name.toLowerCase();
  const typeOk =
    ALLOWED_VIDEO_TYPES.includes(file.type) ||
    lower.endsWith(".mp4") ||
    lower.endsWith(".mov");
  if (!typeOk) {
    return "Upload an MP4 or MOV video.";
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return "Shopify-hosted videos must be 1 GB or smaller.";
  }
  return null;
}

export function numericIdFromGid(gid: string | null | undefined): string | null {
  if (!gid) {
    return null;
  }
  const parts = gid.split("/");
  return parts[parts.length - 1] || null;
}
