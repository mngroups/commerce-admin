import { z } from "zod";

/** `GET /v1/ads/meta`: the shop's Meta connection (never the token). */
export const metaStatusSchema = z.object({
  available: z.boolean(),
  status: z.enum(["none", "pending_account", "active", "reconnect"]),
  ad_account: z.object({ id: z.string(), name: z.string(), currency: z.string() }).nullable(),
  currency_supported: z.boolean(),
  token_expires_at: z.string().nullable(),
  last_synced_at: z.string().nullable(),
  spend_since: z.string().nullable(),
  last_error: z.string().nullable(),
});
export type MetaStatus = z.infer<typeof metaStatusSchema>;

/** `POST /v1/ads/meta/connect`: where to send the seller to approve at Meta. */
export const metaConnectSchema = z.object({ url: z.string() });

export const metaAdAccountSchema = z.object({
  id: z.string(),
  name: z.string(),
  currency: z.string(),
  timezone_name: z.string(),
  account_status: z.number(),
});
export type MetaAdAccount = z.infer<typeof metaAdAccountSchema>;

export const metaAccountsSchema = z.array(metaAdAccountSchema);

/** `POST /v1/ads/meta/complete`: `pick` when the seller still has to choose an ad account. */
export const metaCompleteSchema = z.object({
  result: z.enum(["connected", "pick"]),
  status: metaStatusSchema,
});
export type MetaComplete = z.infer<typeof metaCompleteSchema>;
