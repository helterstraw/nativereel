export function themeEditorDeepLink(options: {
  shop: string;
  apiKey: string;
  blockHandle: string;
  template?: string;
  activateEmbed?: boolean;
}): string {
  const storeHandle = options.shop.replace(".myshopify.com", "");
  const params = new URLSearchParams({
    context: "apps",
  });
  if (options.template) {
    params.set("template", options.template);
  }
  if (options.activateEmbed) {
    params.set("activateAppId", `${options.apiKey}/${options.blockHandle}`);
  } else {
    params.set("addAppBlockId", `${options.apiKey}/${options.blockHandle}`);
    params.set("target", "mainSection");
  }
  return `https://admin.shopify.com/store/${storeHandle}/themes/current/editor?${params.toString()}`;
}
