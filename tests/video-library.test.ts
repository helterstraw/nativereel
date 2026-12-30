import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FILES_QUERY, PRODUCT_MEDIA_QUERY } from "../app/lib/graphql.server";
import {
  LIBRARY_FILES_QUERY,
  excludedLibraryMedia,
  isAllowedStagedUploadUrl,
  libraryMediaKind,
  mergeLibraryMedia,
  stagedUploadInput,
} from "../app/lib/video";
import {
  createStagedUpload,
  listLibraryMedia,
  listShopVideos,
} from "../app/models/widgets.server";

const hostedVideo = {
  __typename: "Video",
  id: "gid://shopify/Video/11",
  alt: "Merchant upload",
  filename: "reel.mp4",
  duration: 12000,
  fileStatus: "READY",
  preview: { image: { url: "https://cdn.shopify.com/preview.jpg" } },
  originalSource: { url: "https://cdn.shopify.com/reel.mp4", mimeType: "video/mp4" },
  sources: [
    {
      url: "https://cdn.shopify.com/reel.m3u8",
      mimeType: "application/x-mpegURL",
    },
  ],
};

const sampleExternalVideo = {
  __typename: "ExternalVideo",
  id: "gid://shopify/ExternalVideo/22",
  alt: "Video of the Snowboard.",
  fileStatus: "READY",
  host: "YOUTUBE",
  originUrl: "https://www.youtube.com/watch?v=0jeoo7Ol3aI",
  embedUrl: "https://www.youtube.com/embed/0jeoo7Ol3aI",
  preview: { image: { url: "https://cdn.shopify.com/hqdefault.jpg" } },
};

const sampleModel = {
  __typename: "Model3d",
  id: "gid://shopify/Model3d/33",
  alt: "3D snowboard",
  filename: "snowboard.glb",
  fileStatus: "READY",
  preview: { image: { url: "https://cdn.shopify.com/model.jpg" } },
};

describe("video library media classification", () => {
  it("queries Shopify Video, ExternalVideo, and Model3d file types", () => {
    expect(LIBRARY_FILES_QUERY).toContain("VIDEO");
    expect(LIBRARY_FILES_QUERY).toContain("EXTERNAL_VIDEO");
    expect(LIBRARY_FILES_QUERY).toContain("MODEL_3D");
    expect(FILES_QUERY).toContain("... on Video");
    expect(FILES_QUERY).toContain("... on ExternalVideo");
    expect(FILES_QUERY).toContain("... on Model3d");
    expect(PRODUCT_MEDIA_QUERY).toContain("... on Video");
    expect(PRODUCT_MEDIA_QUERY).toContain("... on ExternalVideo");
  });

  it("keeps Shopify-hosted videos and excludes the sample YouTube file and 3D models", () => {
    expect(libraryMediaKind(hostedVideo)).toBe("hosted_video");
    expect(libraryMediaKind(sampleExternalVideo)).toBe("external_video");
    expect(libraryMediaKind(sampleModel)).toBe("model_3d");

    const merged = mergeLibraryMedia([
      hostedVideo,
      sampleExternalVideo,
      sampleModel,
      sampleExternalVideo,
    ]);
    expect(merged.videos.map((video) => video.id)).toEqual([hostedVideo.id]);
    expect(merged.excluded.map((file) => file.kind)).toEqual([
      "external_video",
      "model_3d",
    ]);
    expect(excludedLibraryMedia(sampleExternalVideo)?.title).toBe(
      "Video of the Snowboard.",
    );
    expect(excludedLibraryMedia(sampleExternalVideo)?.reason).toMatch(/youtube/i);
    expect(excludedLibraryMedia(sampleModel)?.reason).toMatch(/3D model/);
  });
});

describe("listShopVideos", () => {
  it("lists hosted Files and product videos, and leaves the sample external video unplayable", async () => {
    const admin = {
      graphql: async (query: string) => {
        if (query.includes("NativeReelProductMedia")) {
          return Response.json({
            data: {
              products: {
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [
                  {
                    media: {
                      nodes: [sampleExternalVideo, hostedVideo],
                    },
                  },
                ],
              },
            },
          });
        }
        return Response.json({
          data: {
            files: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [sampleExternalVideo, sampleModel],
            },
          },
        });
      },
    };

    const library = await listLibraryMedia(admin);
    expect(library.videos.map((video) => video.filename)).toEqual(["reel.mp4"]);
    expect(library.excluded.map((file) => file.id)).toEqual([
      sampleExternalVideo.id,
      sampleModel.id,
    ]);
    await expect(listShopVideos(admin)).resolves.toEqual([hostedVideo]);
  });
});

describe("video library upload", () => {
  it("requests a VIDEO staged upload with POST and a string file size", () => {
    expect(
      stagedUploadInput({
        filename: "sample.mp4",
        mimeType: "video/mp4",
        fileSize: 3200000,
      }),
    ).toEqual({
      filename: "sample.mp4",
      mimeType: "video/mp4",
      resource: "VIDEO",
      httpMethod: "POST",
      fileSize: "3200000",
    });
  });

  it("allows Shopify staged upload hosts and rejects other URLs", () => {
    expect(
      isAllowedStagedUploadUrl(
        "https://shopify-video-production-core-originals.storage.googleapis.com",
      ),
    ).toBe(true);
    expect(isAllowedStagedUploadUrl("https://evil.example/upload")).toBe(false);
    expect(isAllowedStagedUploadUrl("http://storage.googleapis.com/upload")).toBe(
      false,
    );
  });

  it("returns the staged target from stagedUploadsCreate", async () => {
    const admin = {
      graphql: async (_query: string, options?: { variables?: Record<string, unknown> }) => {
        expect(options?.variables).toEqual({
          input: [
            {
              filename: "sample.mp4",
              mimeType: "video/mp4",
              resource: "VIDEO",
              httpMethod: "POST",
              fileSize: "3200000",
            },
          ],
        });
        return Response.json({
          data: {
            stagedUploadsCreate: {
              stagedTargets: [
                {
                  url: "https://shopify-video-production-core-originals.storage.googleapis.com",
                  resourceUrl:
                    "https://shopify-video-production-core-originals.storage.googleapis.com?external_video_id=1",
                  parameters: [{ name: "key", value: "tmp/sample.mp4" }],
                },
              ],
              userErrors: [],
            },
          },
        });
      },
    };

    await expect(
      createStagedUpload(admin, {
        filename: "sample.mp4",
        mimeType: "video/mp4",
        fileSize: 3200000,
      }),
    ).resolves.toMatchObject({
      resourceUrl:
        "https://shopify-video-production-core-originals.storage.googleapis.com?external_video_id=1",
    });
  });

  it("posts uploads to the JSON upload route and shows failures", () => {
    const library = readFileSync(
      path.resolve(__dirname, "../app/routes/app.library.tsx"),
      "utf8",
    );
    const uploadRoute = readFileSync(
      path.resolve(__dirname, "../app/routes/app.library-upload.tsx"),
      "utf8",
    );
    expect(library).toContain('fetch("/app/library-upload"');
    expect(library).not.toContain('fetch("/app/library"');
    expect(library).toContain("setUploadError");
    expect(library).toContain('tone="critical"');
    expect(uploadRoute).toContain('intent === "stage"');
    expect(uploadRoute).toContain('intent === "proxy"');
    expect(uploadRoute).toContain('intent === "create"');
    expect(uploadRoute).toContain("Response.json");
  });
});
