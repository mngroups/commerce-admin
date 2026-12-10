import { CHANNEL_TYPES } from "@mono/commerce";
import { z } from "zod";

/** GET /v1/shop/channels, one item. */
export const channelSchema = z.object({
  id: z.string(),
  type: z.enum(CHANNEL_TYPES),
  name: z.string(),
  status: z.enum(["active", "paused"]),
  stock_buffer: z.number(),
});
export const channelListSchema = z.object({ items: z.array(channelSchema) });
export type Channel = z.infer<typeof channelSchema>;
