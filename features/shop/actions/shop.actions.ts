"use server";

import { apiData } from "@/lib/api";

import { type Channel, channelListSchema } from "../schema";

export async function listChannelsAction(): Promise<Channel[]> {
  return (await apiData("/v1/shop/channels", { method: "GET" }, channelListSchema)).items;
}
