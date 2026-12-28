import { Form } from "react-router";
import type { ShopifyVideoNode } from "../lib/video";
import { pickPlaybackUrls } from "../lib/video";

type ProductOption = {
  id: string;
  title: string;
  handle: string;
  variants: { nodes: Array<{ id: string; title: string; price: string }> };
};

type CollectionOption = {
  id: string;
  title: string;
  handle: string;
};

type ExistingVideo = {
  shopifyFileGid: string;
  productGid: string | null;
  variantGid: string | null;
};

export function ReelForm(props: {
  videos: ShopifyVideoNode[];
  products: ProductOption[];
  collections: CollectionOption[];
  errors?: string[];
  defaults?: {
    name: string;
    placement: string;
    layoutStyle: string;
    aspectRatio: string;
    autoplayMuted: boolean;
    productGid: string | null;
    collectionGid: string | null;
    videos: ExistingVideo[];
  };
  allowMultiProduct: boolean;
  submitLabel: string;
}) {
  const defaults = props.defaults;
  const selected = new Set(defaults?.videos.map((video) => video.shopifyFileGid));

  return (
    <Form method="post">
      {props.errors?.length ? (
        <s-banner tone="critical">{props.errors.join(" ")}</s-banner>
      ) : null}

      <s-section heading="Reel details">
        <s-stack gap="base">
          <label>
            Name
            <input
              name="name"
              required
              defaultValue={defaults?.name || ""}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>
          <label>
            Layout
            <select
              name="layoutStyle"
              defaultValue={defaults?.layoutStyle || "INLINE"}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            >
              <option value="INLINE">Inline product page reel</option>
              <option value="BUBBLE">Floating shoppable bubble</option>
              <option value="CAROUSEL">Homepage video carousel</option>
            </select>
          </label>
          <label>
            Placement
            <select
              name="placement"
              defaultValue={defaults?.placement || "PRODUCT"}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            >
              <option value="PRODUCT">Product page</option>
              <option value="COLLECTION">Collection page</option>
              <option value="HOMEPAGE">Homepage</option>
              <option value="GLOBAL">Global / floating</option>
            </select>
          </label>
          <label>
            Aspect ratio
            <select
              name="aspectRatio"
              defaultValue={defaults?.aspectRatio || "RATIO_9_16"}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            >
              <option value="RATIO_9_16">9:16</option>
              <option value="RATIO_1_1">1:1</option>
              <option value="RATIO_16_9">16:9</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              name="autoplayMuted"
              defaultChecked={defaults?.autoplayMuted ?? true}
            />{" "}
            Autoplay muted
          </label>
        </s-stack>
      </s-section>

      <s-section heading="Placement resource">
        <s-paragraph>
          Product and collection reels are written to that resource’s NativeReel
          metafield so Liquid can render them with no app server call.
        </s-paragraph>
        <label>
          Product
          <select
            name="productGid"
            defaultValue={defaults?.productGid || ""}
            style={{ display: "block", width: "100%", marginTop: 4 }}
          >
            <option value="">None</option>
            {props.products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Collection
          <select
            name="collectionGid"
            defaultValue={defaults?.collectionGid || ""}
            style={{ display: "block", width: "100%", marginTop: 4 }}
          >
            <option value="">None</option>
            {props.collections.map((collection) => (
              <option key={collection.id} value={collection.id}>
                {collection.title}
              </option>
            ))}
          </select>
        </label>
      </s-section>

      <s-section heading="Shopify videos (1–10)">
        {props.videos.length === 0 ? (
          <s-paragraph>
            Upload a video in the library first. Only READY Shopify videos can
            play on the storefront.
          </s-paragraph>
        ) : (
          <s-stack gap="base">
            {props.videos.map((video) => {
              const playback = pickPlaybackUrls(video);
              const existing = defaults?.videos.find(
                (item) => item.shopifyFileGid === video.id,
              );
              return (
                <s-box
                  key={video.id}
                  padding="base"
                  borderWidth="base"
                  borderRadius="base"
                >
                  <label>
                    <input
                      type="checkbox"
                      name="videoGid"
                      value={video.id}
                      defaultChecked={selected.has(video.id)}
                    />{" "}
                    {video.filename || video.alt || video.id} (
                    {video.fileStatus || "UNKNOWN"})
                  </label>
                  <input type="hidden" name={`hls:${video.id}`} value={playback.hlsUrl || ""} />
                  <input type="hidden" name={`mp4:${video.id}`} value={playback.mp4Url || ""} />
                  <input
                    type="hidden"
                    name={`poster:${video.id}`}
                    value={playback.posterUrl || ""}
                  />
                  <input
                    type="hidden"
                    name={`duration:${video.id}`}
                    value={video.duration ? String(video.duration) : ""}
                  />
                  <label>
                    Tagged product
                    <select
                      name={`product:${video.id}`}
                      defaultValue={existing?.productGid || ""}
                      style={{ display: "block", width: "100%", marginTop: 4 }}
                    >
                      <option value="">None</option>
                      {props.products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Variant
                    <select
                      name={`variant:${video.id}`}
                      defaultValue={existing?.variantGid || ""}
                      style={{ display: "block", width: "100%", marginTop: 4 }}
                    >
                      <option value="">Default variant</option>
                      {props.products.flatMap((product) =>
                        product.variants.nodes.map((variant) => (
                          <option key={variant.id} value={variant.id}>
                            {product.title} — {variant.title}
                          </option>
                        )),
                      )}
                    </select>
                  </label>
                  {props.allowMultiProduct ? (
                    <label>
                      Extra product GIDs (comma separated, Pro)
                      <input
                        name={`extra:${video.id}`}
                        style={{ display: "block", width: "100%", marginTop: 4 }}
                      />
                    </label>
                  ) : (
                    <s-paragraph>
                      Multi-product tagging is included on NativeReel Pro.
                    </s-paragraph>
                  )}
                </s-box>
              );
            })}
          </s-stack>
        )}
      </s-section>

      <s-button type="submit" variant="primary">
        {props.submitLabel}
      </s-button>
    </Form>
  );
}

export function widgetInputFromForm(form: FormData) {
  const videoGids = form.getAll("videoGid").map(String);
  return {
    name: String(form.get("name") || ""),
    placement: String(form.get("placement") || ""),
    layoutStyle: String(form.get("layoutStyle") || ""),
    aspectRatio: String(form.get("aspectRatio") || ""),
    autoplayMuted: form.get("autoplayMuted") === "on",
    productGid: String(form.get("productGid") || "") || null,
    collectionGid: String(form.get("collectionGid") || "") || null,
    videos: videoGids.map((gid) => {
      const extraRaw = String(form.get(`extra:${gid}`) || "");
      const extraProducts = extraRaw
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
        .map((productGid) => ({
          productGid,
          variantGid: null,
          title: "Product",
          handle: "",
          variantTitle: null,
          priceAmount: null,
          currencyCode: null,
        }));
      return {
        shopifyFileGid: gid,
        hlsUrl: String(form.get(`hls:${gid}`) || "") || null,
        mp4Url: String(form.get(`mp4:${gid}`) || "") || null,
        posterUrl: String(form.get(`poster:${gid}`) || "") || null,
        durationMs: Number(form.get(`duration:${gid}`) || 0) || null,
        productGid: String(form.get(`product:${gid}`) || "") || null,
        variantGid: String(form.get(`variant:${gid}`) || "") || null,
        extraProducts,
      };
    }),
  };
}
