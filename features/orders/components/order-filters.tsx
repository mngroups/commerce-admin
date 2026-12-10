"use client";

import { ListFilters } from "@/components/list-filters";
import { useChannels } from "@/features/shop/hooks/use-channels";

/** Search by order number or buyer name, plus the sales channel. */
export function OrderFilters({
  search,
  channelId,
  onChange,
}: {
  search: string;
  channelId: string | undefined;
  onChange: (patch: Record<string, string | undefined>) => void;
}) {
  const channels = useChannels();
  return (
    <ListFilters
      searchLabel="Cari nomor pesanan atau pembeli"
      values={{ search, channel_id: channelId }}
      selects={[
        {
          name: "channel_id",
          label: "Channel",
          allLabel: "Semua channel",
          options: (channels.data ?? []).map((c) => ({ value: c.id, label: c.name })),
        },
      ]}
      onChange={onChange}
    />
  );
}
