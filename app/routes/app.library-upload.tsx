import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import {
  createShopifyVideoFile,
  createStagedUpload,
  getShopifyVideo,
  uploadFileToStagedTarget,
} from "../models/widgets.server";
import { validateUploadFile } from "../lib/video";

function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");

  try {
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
        return jsonError(validation);
      }
      const target = await createStagedUpload(admin, {
        filename,
        mimeType,
        fileSize,
      });
      return Response.json({ target, error: null });
    }

    if (intent === "proxy") {
      const file = form.get("file");
      const url = String(form.get("url") || "");
      const filename = String(form.get("filename") || "video.mp4");
      const parameters = JSON.parse(String(form.get("parameters") || "[]")) as Array<{
        name: string;
        value: string;
      }>;
      if (!file || typeof file === "string") {
        return jsonError("Choose an MP4 or MOV video to upload.");
      }
      await uploadFileToStagedTarget({ url, parameters }, file, filename);
      return Response.json({ uploaded: true, error: null });
    }

    if (intent === "create") {
      const resourceUrl = String(form.get("resourceUrl") || "");
      const alt = String(form.get("alt") || "NativeReel video");
      if (!resourceUrl) {
        return jsonError("Shopify did not return a staged video URL.");
      }
      const file = await createShopifyVideoFile(admin, resourceUrl, alt);
      if (!file?.id) {
        return jsonError("Shopify did not create the video file.", 502);
      }
      return Response.json({ created: file, error: null });
    }

    if (intent === "status") {
      const id = String(form.get("id") || "");
      const video = await getShopifyVideo(admin, id);
      return Response.json({ video, error: null });
    }

    return jsonError("Unknown upload action.");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "The video upload failed.",
      502,
    );
  }
};
