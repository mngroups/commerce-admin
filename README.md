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

| Variable          | Purpose                                                                  |
| ----------------- | ------------------------------------------------------------------------ |
| `API_BASE_URL`    | `commerce-api` origin (server-only)                                      |
| `AUTH_MODE`       | `credentials` (in-app form) or `sso` (monexa-auth)                       |
| `AUTH_PORTAL_URL` | monexa-auth origin: password change and staff management links           |
| `AUTH_ORG_HINT`   | The client org slug, as on the API                                       |
| `MEDIA_BASE_URL`  | Public base of product media keys: the same value as the API's           |
| `SINGLE_SHOP`     | `true` for jual putus: hides the domain field and the platform shop list |

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build
```

## Known gaps

- **No channel column on the product list.** A product's channels come from `channel_listings`,
  which stay empty until the OMS (project 5). Orders already show and filter by channel.
- **No buyer status-link button on orders.** Rotating `status-token` needs the storefront URL,
  which arrives with project 3.
