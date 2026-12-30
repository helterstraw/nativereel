import { useState } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  createShopifyVideoFile,
  createStagedUpload,
  getShopifyVideo,
  listLibraryMedia,
} from "../models/widgets.server";
import { pickPlaybackUrls, validateUploadFile } from "../lib/video";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const library = await listLibraryMedia(admin);
  return {
    videos: library.videos.map((video) => ({
      ...video,
      playback: pickPlaybackUrls(video),
    })),
    excluded: library.excluded,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");

  if (intent === "refresh") {
    const id = String(form.get("id") || "");
    const video = await getShopifyVideo(admin, id);
    return { refreshed: video, error: null };
  }

  if (intent === "stage") {
    const filename = String(form.get("filename") || "");
    const mimeType = String(form.get("mimeType") || "video/mp4");
    const fileSize = Number(form.get("fileSize") || 0);
    const validation = validateUploadFile({
      name: filename,
      type: mimeType,
      size: fileSize,
    });
    if (validation) {
      return Response.json({ error: validation });
    }
    const target = await createStagedUpload(admin, {
      filename,
      mimeType,
      fileSize,
    });
    return Response.json({ target, error: null });
  }

  if (intent === "create") {
    const resourceUrl = String(form.get("resourceUrl") || "");
    const alt = String(form.get("alt") || "NativeReel video");
    const file = await createShopifyVideoFile(admin, resourceUrl, alt);
    return Response.json({ created: file, error: null });
  }

  return Response.json({ error: "Unknown action" });
};

export default function LibraryPage() {
  const { videos, excluded } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [status, setStatus] = useState<string>("");

  async function uploadFile(file: File) {
    const validation = validateUploadFile(file);
    if (validation) {
      setStatus(validation);
      return;
    }
    setStatus("Preparing Shopify upload…");
    const stageBody = new FormData();
    stageBody.set("intent", "stage");
    stageBody.set("filename", file.name);
    stageBody.set("mimeType", file.type || "video/mp4");
    stageBody.set("fileSize", String(file.size));
    const stageResponse = await fetch("/app/library", {
      method: "POST",
      body: stageBody,
    });
    const stageJson = (await stageResponse.json()) as {
      error?: string | null;
      target?: {
        url: string;
        resourceUrl: string;
        parameters: Array<{ name: string; value: string }>;
      };
    };
    if (stageJson.error || !stageJson.target) {
      setStatus(stageJson.error || "Could not start the Shopify upload.");
      return;
    }

    setStatus("Uploading to Shopify Files…");
    const uploadBody = new FormData();
    for (const parameter of stageJson.target.parameters) {
      uploadBody.append(parameter.name, parameter.value);
    }
    uploadBody.append("file", file);
    const uploadResponse = await fetch(stageJson.target.url, {
      method: "POST",
      body: uploadBody,
    });
    if (!uploadResponse.ok) {
      setStatus("Shopify rejected the file upload.");
      return;
    }

    const createBody = new FormData();
    createBody.set("intent", "create");
    createBody.set("resourceUrl", stageJson.target.resourceUrl);
    createBody.set("alt", file.name);
    const createResponse = await fetch("/app/library", {
      method: "POST",
      body: createBody,
    });
    const createJson = (await createResponse.json()) as {
      error?: string | null;
      created?: { id: string };
    };
    if (createJson.error) {
      setStatus(createJson.error);
      return;
    }
    setStatus("Upload complete. Shopify is transcoding the video to HLS/MP4.");
    window.location.reload();
  }

  return (
    <s-page heading="Video library">
      <s-section heading="Upload to Shopify Files">
        <s-paragraph>
          MP4 or MOV, up to 1 GB and 10 minutes. Files are stored on Shopify’s
          CDN and transcoded automatically. NativeReel never hosts the video
          bytes.
        </s-paragraph>
        <input
          type="file"
          accept="video/mp4,video/quicktime,.mp4,.mov"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) {
              void uploadFile(file);
            }
          }}
        />
        {status ? <s-paragraph>{status}</s-paragraph> : null}
        {actionData && "error" in actionData && actionData.error ? (
          <s-banner tone="critical">{actionData.error}</s-banner>
        ) : null}
      </s-section>

      <s-section heading="Shopify videos">
        {videos.length === 0 ? (
          <s-paragraph>
            No Shopify-hosted videos yet. Upload an MP4 or MOV above, or add a
            hosted video in Shopify Admin → Content → Files. YouTube, Vimeo, and
            3D model files cannot play in a NativeReel reel.
          </s-paragraph>
        ) : (
          <s-stack gap="base">
            {videos.map((video) => (
              <s-box
                key={video.id}
                padding="base"
                borderWidth="base"
                borderRadius="base"
              >
                <s-stack direction="inline" gap="base">
                  {video.playback.posterUrl ? (
                    <img
                      src={video.playback.posterUrl}
                      alt={video.alt || video.filename || "Video poster"}
                      width={72}
                      height={128}
                      style={{ objectFit: "cover", borderRadius: 8 }}
                    />
                  ) : null}
                  <s-stack gap="small">
                    <s-heading>{video.filename || video.alt || video.id}</s-heading>
                    <s-text>
                      Status: {video.fileStatus || "UNKNOWN"}
                      {video.duration
                        ? ` · ${Math.round(video.duration / 1000)}s`
                        : ""}
                    </s-text>
                    <s-text>{video.id}</s-text>
                    {video.fileStatus !== "READY" ? (
                      <Form method="post">
                        <input type="hidden" name="intent" value="refresh" />
                        <input type="hidden" name="id" value={video.id} />
                        <s-button type="submit">Refresh status</s-button>
                      </Form>
                    ) : null}
                  </s-stack>
                </s-stack>
              </s-box>
            ))}
          </s-stack>
        )}
        {navigation.state !== "idle" ? <s-paragraph>Updating…</s-paragraph> : null}
      </s-section>

      {excluded.length > 0 ? (
        <s-section heading="Files NativeReel cannot play">
          <s-paragraph>
            These Files entries are not Shopify-hosted videos, so they stay out
            of the reel picker.
          </s-paragraph>
          <s-stack gap="base">
            {excluded.map((file) => (
              <s-box
                key={file.id}
                padding="base"
                borderWidth="base"
                borderRadius="base"
              >
                <s-heading>{file.title}</s-heading>
                <s-paragraph>{file.reason}</s-paragraph>
                <s-text>{file.id}</s-text>
              </s-box>
            ))}
          </s-stack>
        </s-section>
      ) : null}
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
