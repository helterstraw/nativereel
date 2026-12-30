import { useState } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getShopifyVideo, listLibraryMedia } from "../models/widgets.server";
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

  if (intent === "stage" || intent === "create") {
    return Response.json(
      {
        error:
          "Use the video library upload form. This page action does not accept file uploads.",
      },
      { status: 400 },
    );
  }

  return Response.json({ error: "Unknown action" });
};

export default function LibraryPage() {
  const { videos, excluded } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [status, setStatus] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");

  async function readJson<T>(response: Response): Promise<T> {
    const text = await response.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(
        response.ok
          ? "NativeReel received an unexpected response while uploading."
          : `Upload request failed (${response.status}).`,
      );
    }
  }

  async function postUpload<T>(body: FormData): Promise<T> {
    const response = await fetch("/app/library-upload", {
      method: "POST",
      body,
    });
    const json = await readJson<T & { error?: string | null }>(response);
    if (!response.ok || json.error) {
      throw new Error(json.error || `Upload request failed (${response.status}).`);
    }
    return json;
  }

  async function uploadFile(file: File) {
    setUploadError("");
    const validation = validateUploadFile(file);
    if (validation) {
      setUploadError(validation);
      setStatus("");
      return;
    }

    try {
      setStatus("Preparing Shopify upload…");
      const stageBody = new FormData();
      stageBody.set("intent", "stage");
      stageBody.set("filename", file.name);
      stageBody.set("mimeType", file.type || "video/mp4");
      stageBody.set("fileSize", String(file.size));
      const stageJson = await postUpload<{
        target?: {
          url: string;
          resourceUrl: string;
          parameters: Array<{ name: string; value: string }>;
        };
      }>(stageBody);
      if (!stageJson.target) {
        throw new Error("Could not start the Shopify upload.");
      }

      setStatus("Uploading to Shopify Files…");
      const uploadBody = new FormData();
      for (const parameter of stageJson.target.parameters) {
        uploadBody.append(parameter.name, parameter.value);
      }
      uploadBody.append("file", file);
      let uploaded = false;
      try {
        const uploadResponse = await fetch(stageJson.target.url, {
          method: "POST",
          body: uploadBody,
        });
        uploaded = uploadResponse.ok;
        if (!uploadResponse.ok) {
          throw new Error(`Shopify rejected the file upload (${uploadResponse.status}).`);
        }
      } catch {
        setStatus("Retrying the upload through NativeReel…");
        const proxyBody = new FormData();
        proxyBody.set("intent", "proxy");
        proxyBody.set("url", stageJson.target.url);
        proxyBody.set("filename", file.name);
        proxyBody.set("parameters", JSON.stringify(stageJson.target.parameters));
        proxyBody.set("file", file);
        await postUpload(proxyBody);
        uploaded = true;
      }
      if (!uploaded) {
        throw new Error("Shopify rejected the file upload.");
      }

      setStatus("Saving the video in Shopify Files…");
      const createBody = new FormData();
      createBody.set("intent", "create");
      createBody.set("resourceUrl", stageJson.target.resourceUrl);
      createBody.set("alt", file.name);
      const createJson = await postUpload<{ created?: { id: string } }>(createBody);
      if (!createJson.created?.id) {
        throw new Error("Shopify did not create the video file.");
      }

      setStatus("Shopify is transcoding the video to HLS/MP4…");
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const statusBody = new FormData();
        statusBody.set("intent", "status");
        statusBody.set("id", createJson.created.id);
        const statusJson = await postUpload<{
          video?: { fileStatus?: string | null } | null;
        }>(statusBody);
        const fileStatus = statusJson.video?.fileStatus;
        if (fileStatus === "READY") {
          setStatus("Upload complete.");
          window.location.reload();
          return;
        }
        if (fileStatus === "FAILED") {
          throw new Error("Shopify could not process this video.");
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      setStatus("Upload saved. Shopify is still processing the video.");
      window.location.reload();
    } catch (error) {
      setStatus("");
      setUploadError(
        error instanceof Error ? error.message : "The video upload failed.",
      );
    }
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
        {uploadError ? <s-banner tone="critical">{uploadError}</s-banner> : null}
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
