# Deploy NativeReel app config and the theme app extension

`shopify app deploy` creates and releases one Shopify app version. That version includes the app configuration in `shopify.app.toml` and every extension in `extensions/`. It does not deploy the Render web service.

The Dev Dashboard version form can release app URL, redirects, scopes, and ordinary webhooks. It does not include extensions. Shopify also says mandatory compliance webhooks are set in the app configuration file, not in the dashboard. App proxy can be set in a dashboard version or in `shopify.app.toml`. Use Shopify CLI so the proxy, the three compliance webhooks, and the NativeReel theme app extension ship in the same version.

References:

- [Deploy app versions](https://shopify.dev/docs/apps/launch/deployment/deploy-app-versions)
- [app deploy](https://shopify.dev/docs/api/shopify-cli/app/app-deploy)
- [Deploy app components in a CD pipeline](https://shopify.dev/docs/apps/launch/deployment/deploy-in-ci-cd-pipeline)
- [Manage service accounts](https://shopify.dev/docs/apps/build/cli-for-apps/service-accounts)
- [App configuration](https://shopify.dev/docs/apps/build/cli-for-apps/app-configuration)
- [App proxies](https://shopify.dev/docs/apps/build/online-store/app-proxies)
- [Migrate from the Partner Dashboard](https://shopify.dev/docs/apps/build/dev-dashboard/migrate-from-partners)

## Token

Use a **service account token** in `SHOPIFY_SERVICE_ACCOUNT_TOKEN`. Shopify CLI 5.0 or later is required.

This works for organisations created in the Dev Dashboard. Service accounts belong to the organisation. Create the token in the Dev Dashboard, not in the old Partner Dashboard CLI tokens page.

Create it:

1. Open [Shopify Dev Dashboard](https://dev.shopify.com/dashboard).
2. Select organisation **Strawberry Productions**.
3. Open app **NativeReel**.
4. Go to **Settings**.
5. In **App CLI automation token**, click **Manage**.
6. Click **Add service account**.
7. Name it, for example `NativeReel deploy`.
8. Choose a token expiry: 30, 90, or 180 days.
9. Select **App development**, then choose **NativeReel**.
10. Click **Add service account** and copy the token immediately. It is shown only once.

The same service accounts are also listed in organisation **Settings > Users > Security**. From the Dev Dashboard, open **Organization settings**, then **Users**, then **Security**.

Do not put the token in git.

Older variables:

- `SHOPIFY_APP_AUTOMATION_TOKEN` still works for tokens that already exist, but it is deprecated.
- `SHOPIFY_CLI_PARTNERS_TOKEN` is a Partner Dashboard CLI token. New ones cannot be created, and remaining tokens expire by 6 February 2027.
- Do not set either old variable together with `SHOPIFY_SERVICE_ACCOUNT_TOKEN`.

A service account token can run `shopify app deploy`. It cannot read the app client secret. Deploy does not need the client secret.

## Deploy command

From the repository root, with Shopify CLI 5.0 or later:

```bash
export SHOPIFY_SERVICE_ACCOUNT_TOKEN=your-token-value
shopify app deploy --allow-updates --no-input
```

`--allow-updates` lets the command add or update configuration and extensions without a confirmation prompt. `--no-input` disables interactive prompts and browser login. The default config file is `shopify.app.toml`, so `--config` is optional. To name it explicitly:

```bash
shopify app deploy --config shopify.app.toml --allow-updates --no-input
```

That command deploys both:

- App configuration: app URL, redirects, scopes, app proxy, ordinary webhooks, and compliance webhooks `customers/data_request`, `customers/redact`, and `shop/redact`
- The theme app extension in `extensions/nativereel-theme-extension`

Shopify deploys configuration and extensions together. There is no supported command that deploys only the configuration.

After the version is released, update Render `SCOPES` to:

```
read_products,write_products,read_files,write_files,write_app_proxy
```

If the development store already has NativeReel installed, approve the new `write_app_proxy` scope. If `/apps/nativereel` does not appear, uninstall and reinstall the app so the proxy prefix and subpath apply.

## What this deploy does not do

- It does not deploy the Render server. Render deploys from `main` on its own.
- It does not install the theme app block. After the extension is released, add **Shoppable reel** or enable **Shoppable bubble** in the theme editor.
