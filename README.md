# Commerce Admin

The seller back-office of the Monexa commerce platform: dashboard, products (variants, media,
stock), categories, orders (manual payment confirmation, tracking number, cancel), vouchers,
customers (with CSV export), shop settings, and a shop list for MN operators. It talks only to
the `commerce-api` seller API (`/v1`).

Built from `monexa-app-template`: Next.js 16, React 19, `@mono/ui`, `@mono/auth`, TanStack Query,
Zod, react-hook-form, Biome, Vitest (80% coverage enforced). Agent rules: [CLAUDE.md](CLAUDE.md).

## Setup

1. Registry access: set `GITLAB_PACKAGE_GROUP_ID` and keep a `read_package_registry` token in
   Keychain as `monexa-gitlab-npm` (or `GITLAB_NPM_TOKEN`). `@mono/commerce` installs from
   `../.local-packages/mono-commerce-0.1.1.tgz` until it is published.
2. `cp .env.example .env.local` and set the values below.
3. Run:

```bash
nvm use && corepack enable
pnpm registry:run install
pnpm dev           # http://localhost:3000
```

## Environment

| Variable           | Purpose                                                                     |
| ------------------ | --------------------------------------------------------------------------- |
| `API_BASE_URL`     | `commerce-api` origin (server-only)                                         |
| `AUTH_MODE`        | `credentials` (in-app form) or `sso` (monexa-auth)                          |
| `AUTH_PORTAL_URL`  | monexa-auth origin: password change, company logo and organization theme    |
| `AUTH_ORG_HINT`    | The client org slug, as on the API                                          |
| `MEDIA_BASE_URL`   | Public base of product media keys: the same value as the API's              |
| `SINGLE_SHOP`      | `true` for jual putus: hides the domain field and the platform shop list    |
| `SUPPORT_WHATSAPP` | WhatsApp number (62…) for the "Bantuan" button; unset or malformed hides it |
| `SUPPORT_HOURS`    | Optional service hours shown in the Bantuan dialog                          |
| `API_CLIENT_DEBUG` | `true` logs every API request on the server                                 |

## Running against a local API

`commerce-api` serves on `:8090` (`PORT=8090`; `:8080` is taken on the dev machine). Log in with the API's dev issuer (`pnpm dev:issuer`, `:9000`) in `credentials` mode: `owner/owner123` (shop owner), `staff/staff123` (limited), `operator/operator123` (platform shop list). The full flow, including S3 storage for product photos, is in [docs/e2e-walkthrough.md](docs/e2e-walkthrough.md).

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build
```

## Known gaps

- **No channel column on the product list.** A product's channels come from `channel_listings`,
  which stay empty until the OMS (project 5). Orders already show and filter by channel.
- **No buyer status-link button on orders.** Rotating `status-token` needs the storefront URL,
  which arrives with project 3.
- **Stock history shows no product name.** `GET /v1/stock/movements` returns the variant id only,
  so the history is opened per variant from the product page.
- **Voucher codes are letters and digits only.** The API rejects `-` and `_`.
- **A voucher edit link (`?modal=edit&target=<id>`) works only for a voucher on the current
  page.** There is no single-voucher read in the UI.
