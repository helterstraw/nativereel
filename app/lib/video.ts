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

export const LIBRARY_FILES_QUERY =
  "media_type:'VIDEO,EXTERNAL_VIDEO,MODEL_3D'";

export type LibraryMediaNode = {
  __typename?: string | null;
  id?: string | null;
  alt?: string | null;
  filename?: string | null;
  duration?: number | null;
  fileStatus?: string | null;
  host?: string | null;
  originUrl?: string | null;
  embedUrl?: string | null;
  preview?: { image?: { url?: string | null } | null } | null;
  originalSource?: ShopifyVideoSource | null;
  sources?: ShopifyVideoSource[] | null;
};

export type ExcludedLibraryMedia = {
  id: string;
  kind: "external_video" | "model_3d";
  title: string;
  reason: string;
  previewUrl: string | null;
};

export function libraryMediaKind(
  node: LibraryMediaNode | null | undefined,
): "hosted_video" | "external_video" | "model_3d" | "other" {
  const typename = node?.__typename || "";
  const id = node?.id || "";
  if (typename === "Video" || id.includes("/Video/")) {
    return "hosted_video";
  }
  if (typename === "ExternalVideo" || id.includes("/ExternalVideo/")) {
    return "external_video";
  }
  if (typename === "Model3d" || id.includes("/Model3d/")) {
    return "model_3d";
  }
  return "other";
}

export function isShopifyHostedVideo(
  node: LibraryMediaNode | null | undefined,
): node is ShopifyVideoNode {
  return Boolean(node?.id) && libraryMediaKind(node) === "hosted_video";
}

export function excludedLibraryMedia(
  node: LibraryMediaNode | null | undefined,
): ExcludedLibraryMedia | null {
  if (!node?.id) {
    return null;
  }
  const kind = libraryMediaKind(node);
  if (kind === "external_video") {
    const host = (node.host || "external").toLowerCase();
    return {
      id: node.id,
      kind,
      title: node.alt || node.originUrl || node.id,
      reason: `This is a ${host} video hosted outside Shopify. NativeReel reels play Shopify-hosted MP4 or HLS files only, so YouTube and Vimeo embeds are not added to the library.`,
      previewUrl: node.preview?.image?.url || null,
    };
  }
  if (kind === "model_3d") {
    return {
      id: node.id,
      kind,
      title: node.filename || node.alt || node.id,
      reason:
        "This is a 3D model, not a video. NativeReel reels use Shopify-hosted videos only.",
      previewUrl: node.preview?.image?.url || null,
    };
  }
  return null;
}

export function mergeLibraryMedia(nodes: Array<LibraryMediaNode | null | undefined>): {
  videos: ShopifyVideoNode[];
  excluded: ExcludedLibraryMedia[];
} {
  const videos: ShopifyVideoNode[] = [];
  const excluded: ExcludedLibraryMedia[] = [];
  const seen = new Set<string>();

  for (const node of nodes) {
    if (!node?.id || seen.has(node.id)) {
      continue;
    }
    seen.add(node.id);
    if (isShopifyHostedVideo(node)) {
      videos.push(node);
      continue;
    }
    const skipped = excludedLibraryMedia(node);
    if (skipped) {
      excluded.push(skipped);
    }
  }

  return { videos, excluded };
}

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

export function stagedUploadInput(file: {
  filename: string;
  mimeType: string;
  fileSize: number;
}) {
  return {
    filename: file.filename,
    mimeType: file.mimeType || "video/mp4",
    resource: "VIDEO" as const,
    httpMethod: "POST" as const,
    fileSize: String(file.fileSize),
  };
}

export function isAllowedStagedUploadUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return false;
    }
    return (
      parsed.hostname === "storage.googleapis.com" ||
      parsed.hostname.endsWith(".storage.googleapis.com") ||
      parsed.hostname === "shopify.com" ||
      parsed.hostname.endsWith(".shopify.com") ||
      parsed.hostname.endsWith(".shopifycdn.com")
    );
  } catch {
    return false;
  }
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
