"use client";

import { ListFilters } from "@/components/list-filters";
import { useChannels } from "@/features/shop/hooks/use-channels";
import { useFeatureFlag } from "@/lib/feature-flags/client";

/**
 * Search by order number or buyer name, plus the sales channel behind `orderChannelFilter`: every
 * shop has a mall channel, but orders only come from the shop's own store for now. A channel
 * already in the URL keeps its select, so it can be cleared.
 */
export function OrderFilters({
  search,
  channelId,
  onChange,
}: {
  search: string;
  channelId: string | undefined;
  onChange: (patch: Record<string, string | undefined>) => void;
}) {
  const showChannel = useFeatureFlag("orderChannelFilter") || Boolean(channelId);
  const channels = useChannels().data ?? [];
  return (
    <ListFilters
      // The selects' form is built on mount; remount when the channel select comes or goes.
      key={showChannel ? "channel" : "search"}
      searchLabel="Cari nomor pesanan atau pembeli"
      values={{ search, channel_id: channelId }}
      selects={
        showChannel
          ? [
              {
                name: "channel_id",
                label: "Channel",
                allLabel: "Semua channel",
                options: channels.map((c) => ({ value: c.id, label: c.name })),
              },
            ]
          : []
      }
      onChange={onChange}
    />
  );
}
