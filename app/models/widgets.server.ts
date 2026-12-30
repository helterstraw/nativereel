import prisma from "../db.server";
import { canUseFeature } from "../lib/billing";
import {
  METAFIELD_NAMESPACE,
  RESOURCE_REEL_KEY,
  SHOP_SETTINGS_KEY,
  SHOP_WIDGETS_KEY,
  metafieldJsonValue,
  serializeCollectionReel,
  serializeProductReel,
  serializeSettings,
  serializeStorefrontPayload,
  validateWidgetInput,
  type VideoRecord,
  type WidgetInput,
  type WidgetRecord,
} from "../lib/metafields";
import {
  COLLECTIONS_QUERY,
  FILE_CREATE_MUTATION,
  FILE_STATUS_QUERY,
  FILES_QUERY,
  METAFIELDS_SET_MUTATION,
  PRODUCT_MEDIA_QUERY,
  PRODUCTS_QUERY,
  STAGED_UPLOADS_MUTATION,
  adminGraphql,
} from "../lib/graphql.server";
import {
  LIBRARY_FILES_QUERY,
  isAllowedStagedUploadUrl,
  mergeLibraryMedia,
  pickPlaybackUrls,
  stagedUploadInput,
  type ExcludedLibraryMedia,
  type LibraryMediaNode,
  type ShopifyVideoNode,
} from "../lib/video";
import type { BillingStatus, PlanTier, TaggedProduct } from "../lib/types";
import { getOrCreateShopSettings } from "./shop.server";

type AdminClient = {
  graphql: (
    query: string,
    options?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

function toWidgetRecord(widget: {
  id: string;
  name: string;
  placement: string;
  layoutStyle: string;
  aspectRatio: string;
  autoplayMuted: boolean;
  productGid: string | null;
  collectionGid: string | null;
  enabled: boolean;
  videos: VideoRecord[];
}): WidgetRecord {
  return widget;
}

export async function listWidgets(shop: string) {
  return prisma.reelWidget.findMany({
    where: { shop },
    include: { videos: { orderBy: { sortOrder: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getWidget(shop: string, id: string) {
  return prisma.reelWidget.findFirst({
    where: { shop, id },
    include: { videos: { orderBy: { sortOrder: "asc" } } },
  });
}

async function listFileMedia(admin: AdminClient) {
  const nodes: LibraryMediaNode[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 4; page += 1) {
    const data: {
      files: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: LibraryMediaNode[];
      };
    } = await adminGraphql(admin, FILES_QUERY, {
      cursor,
      query: LIBRARY_FILES_QUERY,
    });
    nodes.push(...data.files.nodes);
    if (!data.files.pageInfo.hasNextPage) {
      break;
    }
    cursor = data.files.pageInfo.endCursor;
  }
  return nodes;
}

async function listProductMedia(admin: AdminClient) {
  const nodes: LibraryMediaNode[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 4; page += 1) {
    const data: {
      products: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: Array<{ media?: { nodes?: LibraryMediaNode[] | null } | null }>;
      };
    } = await adminGraphql(admin, PRODUCT_MEDIA_QUERY, { cursor });
    for (const product of data.products.nodes) {
      nodes.push(...(product.media?.nodes || []));
    }
    if (!data.products.pageInfo.hasNextPage) {
      break;
    }
    cursor = data.products.pageInfo.endCursor;
  }
  return nodes;
}

export async function listLibraryMedia(admin: AdminClient): Promise<{
  videos: ShopifyVideoNode[];
  excluded: ExcludedLibraryMedia[];
}> {
  const fileNodes = await listFileMedia(admin);
  let productNodes: LibraryMediaNode[] = [];
  try {
    productNodes = await listProductMedia(admin);
  } catch {
    productNodes = [];
  }
  return mergeLibraryMedia([...fileNodes, ...productNodes]);
}

export async function listShopVideos(admin: AdminClient) {
  const library = await listLibraryMedia(admin);
  return library.videos;
}

export async function createStagedUpload(
  admin: AdminClient,
  file: { filename: string; mimeType: string; fileSize: number },
) {
  const data = await adminGraphql<{
    stagedUploadsCreate: {
      stagedTargets: Array<{
        url: string;
        resourceUrl: string;
        parameters: Array<{ name: string; value: string }>;
      }>;
      userErrors: Array<{ message: string }>;
    };
  }>(admin, STAGED_UPLOADS_MUTATION, {
    input: [stagedUploadInput(file)],
  });
  const error = data.stagedUploadsCreate.userErrors[0];
  if (error) {
    throw new Error(error.message);
  }
  const target = data.stagedUploadsCreate.stagedTargets[0];
  if (!target?.url || !target.resourceUrl) {
    throw new Error("Shopify did not return a video upload target.");
  }
  return target;
}

export async function uploadFileToStagedTarget(
  target: {
    url: string;
    parameters: Array<{ name: string; value: string }>;
  },
  file: Blob,
  filename: string,
) {
  if (!isAllowedStagedUploadUrl(target.url)) {
    throw new Error("Shopify returned an upload URL that NativeReel will not use.");
  }
  const body = new FormData();
  for (const parameter of target.parameters) {
    body.append(parameter.name, parameter.value);
  }
  body.append("file", file, filename);
  const response = await fetch(target.url, { method: "POST", body });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 180);
    throw new Error(
      detail
        ? `Shopify rejected the file upload (${response.status}): ${detail}`
        : `Shopify rejected the file upload (${response.status}).`,
    );
  }
}

export async function createShopifyVideoFile(
  admin: AdminClient,
  resourceUrl: string,
  alt: string,
) {
  const data = await adminGraphql<{
    fileCreate: {
      files: Array<{ id: string; fileStatus: string }>;
      userErrors: Array<{ message: string }>;
    };
  }>(admin, FILE_CREATE_MUTATION, {
    files: [
      {
        originalSource: resourceUrl,
        contentType: "VIDEO",
        alt,
      },
    ],
  });
  const error = data.fileCreate.userErrors[0];
  if (error) {
    throw new Error(error.message);
  }
  const file = data.fileCreate.files[0];
  if (!file?.id) {
    throw new Error("Shopify did not create the video file.");
  }
  return file;
}

export async function getShopifyVideo(admin: AdminClient, id: string) {
  const data = await adminGraphql<{ node: ShopifyVideoNode | null }>(
    admin,
    FILE_STATUS_QUERY,
    { id },
  );
  return data.node;
}

export async function searchProducts(admin: AdminClient, query: string) {
  const data = await adminGraphql<{
    products: {
      nodes: Array<{
        id: string;
        title: string;
        handle: string;
        featuredMedia?: { preview?: { image?: { url?: string | null } | null } | null } | null;
        variants: { nodes: Array<{ id: string; title: string; price: string }> };
      }>;
    };
  }>(admin, PRODUCTS_QUERY, { query: query || null });
  return data.products.nodes;
}

export async function searchCollections(admin: AdminClient, query: string) {
  const data = await adminGraphql<{
    collections: { nodes: Array<{ id: string; title: string; handle: string }> };
  }>(admin, COLLECTIONS_QUERY, { query: query || null });
  return data.collections.nodes;
}

export async function saveWidget(options: {
  shop: string;
  widgetId?: string;
  input: WidgetInput;
  planTier: PlanTier;
  billingStatus: BillingStatus;
  previewMode: boolean;
}) {
  const allowMultiProduct = canUseFeature(
    options.planTier,
    options.billingStatus,
    options.previewMode,
    "multiProductTagging",
  );
  const errors = validateWidgetInput(options.input, { allowMultiProduct });
  if (errors.length) {
    return { errors, widget: null };
  }

  const videoCreates = options.input.videos.map((video, index) => ({
    shopifyFileGid: video.shopifyFileGid,
    hlsUrl: video.hlsUrl || null,
    mp4Url: video.mp4Url || null,
    posterUrl: video.posterUrl || null,
    durationMs: video.durationMs ?? null,
    sortOrder: index,
    productGid: video.productGid || null,
    variantGid: video.variantGid || null,
    extraProducts: allowMultiProduct
      ? JSON.stringify(video.extraProducts || [])
      : null,
  }));

  if (options.widgetId) {
    await prisma.reelVideo.deleteMany({ where: { widgetId: options.widgetId } });
    const widget = await prisma.reelWidget.update({
      where: { id: options.widgetId },
      data: {
        name: options.input.name.trim(),
        placement: options.input.placement,
        layoutStyle: options.input.layoutStyle,
        aspectRatio: options.input.aspectRatio,
        autoplayMuted: options.input.autoplayMuted,
        productGid: options.input.productGid || null,
        collectionGid: options.input.collectionGid || null,
        videos: { create: videoCreates },
      },
      include: { videos: true },
    });
    return { errors: [], widget };
  }

  const widget = await prisma.reelWidget.create({
    data: {
      shop: options.shop,
      name: options.input.name.trim(),
      placement: options.input.placement,
      layoutStyle: options.input.layoutStyle,
      aspectRatio: options.input.aspectRatio,
      autoplayMuted: options.input.autoplayMuted,
      productGid: options.input.productGid || null,
      collectionGid: options.input.collectionGid || null,
      videos: { create: videoCreates },
    },
    include: { videos: true },
  });
  return { errors: [], widget };
}

export async function deleteWidget(shop: string, id: string) {
  const widget = await prisma.reelWidget.findFirst({ where: { shop, id } });
  if (!widget) {
    return null;
  }
  await prisma.reelWidget.delete({ where: { id } });
  return widget;
}

export async function hydrateVideoProductCache(
  admin: AdminClient,
  widgetId: string,
) {
  const videos = await prisma.reelVideo.findMany({ where: { widgetId } });
  for (const video of videos) {
    if (!video.productGid) {
      continue;
    }
    const products = await searchProducts(admin, `id:${video.productGid.split("/").pop()}`);
    const product = products.find((item) => item.id === video.productGid) || products[0];
    if (!product) {
      continue;
    }
    const variant =
      product.variants.nodes.find((item) => item.id === video.variantGid) ||
      product.variants.nodes[0];
    await prisma.reelVideo.update({
      where: { id: video.id },
      data: {
        productTitle: product.title,
        productHandle: product.handle,
        variantGid: variant?.id || video.variantGid,
        variantTitle: variant?.title || null,
        priceAmount: variant?.price || null,
      },
    });
  }
}

export async function syncShopMetafields(
  admin: AdminClient,
  shop: string,
  shopId: string,
) {
  const settings = await getOrCreateShopSettings(shop);
  const widgets = await listWidgets(shop);
  const records = widgets.map((widget) => toWidgetRecord(widget));
  const payload = serializeStorefrontPayload(settings, records);
  const settingsPayload = serializeSettings(settings);

  const metafields: Array<Record<string, string>> = [
    {
      ownerId: shopId,
      namespace: METAFIELD_NAMESPACE,
      key: SHOP_WIDGETS_KEY,
      type: "json",
      value: metafieldJsonValue(payload),
    },
    {
      ownerId: shopId,
      namespace: METAFIELD_NAMESPACE,
      key: SHOP_SETTINGS_KEY,
      type: "json",
      value: metafieldJsonValue(settingsPayload),
    },
  ];

  const productIds = new Set(
    records
      .filter((widget) => widget.placement === "PRODUCT" && widget.productGid)
      .map((widget) => widget.productGid as string),
  );
  for (const productGid of productIds) {
    metafields.push({
      ownerId: productGid,
      namespace: METAFIELD_NAMESPACE,
      key: RESOURCE_REEL_KEY,
      type: "json",
      value: metafieldJsonValue(serializeProductReel(settings, records, productGid)),
    });
  }

  const collectionIds = new Set(
    records
      .filter((widget) => widget.placement === "COLLECTION" && widget.collectionGid)
      .map((widget) => widget.collectionGid as string),
  );
  for (const collectionGid of collectionIds) {
    metafields.push({
      ownerId: collectionGid,
      namespace: METAFIELD_NAMESPACE,
      key: RESOURCE_REEL_KEY,
      type: "json",
      value: metafieldJsonValue(
        serializeCollectionReel(settings, records, collectionGid),
      ),
    });
  }

  const data = await adminGraphql<{
    metafieldsSet: { userErrors: Array<{ message: string }> };
  }>(admin, METAFIELDS_SET_MUTATION, { metafields });
  if (data.metafieldsSet.userErrors.length) {
    throw new Error(data.metafieldsSet.userErrors.map((error) => error.message).join("; "));
  }
}

export function playbackFromShopifyVideo(video: ShopifyVideoNode) {
  return pickPlaybackUrls(video);
}

export type { TaggedProduct };
