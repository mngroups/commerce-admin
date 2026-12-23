"use client";

import { Button } from "@mono/ui";
import { cn } from "@mono/utils";
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Fragment, useState } from "react";

import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

import type { AdsAd, AdsCampaign } from "../schema";

const TH = "px-3 py-2 text-left font-medium whitespace-nowrap";
const TD = "px-3 py-2 whitespace-nowrap";
const NUM = "text-right tabular-nums";

type Row = Pick<AdsAd, "sessions" | "add_to_cart" | "paid_orders" | "revenue" | "ads_manager_url">;

function Counts({ row }: { row: Row }) {
  return (
    <>
      <td className={cn(TD, NUM)}>{formatCount(row.sessions)}</td>
      <td className={cn(TD, NUM)}>{formatCount(row.add_to_cart)}</td>
      <td className={cn(TD, NUM)}>{formatCount(row.paid_orders)}</td>
      <td className={cn(TD, NUM)}>{formatRupiah(row.revenue)}</td>
      <td className={cn(TD, "text-right")}>
        {row.ads_manager_url && (
          <Button asChild size="sm" variant="outline" className="min-h-9">
            <a href={row.ads_manager_url} target="_blank" rel="noopener noreferrer">
              Buka di Ads Manager
              <ExternalLink aria-hidden />
            </a>
          </Button>
        )}
      </td>
    </>
  );
}

function CampaignRows({ campaign }: { campaign: AdsCampaign }) {
  const [open, setOpen] = useState(false);
  const name = campaign.name ?? "Kampanye tanpa nama";
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <Fragment>
      <tr data-testid="campaign-row">
        <td className="px-3 py-2 font-medium">
          <div className="flex min-w-0 items-center gap-1">
            {campaign.ads.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                aria-expanded={open}
                aria-label={`${open ? "Sembunyikan" : "Tampilkan"} iklan ${name}`}
                onClick={() => setOpen((v) => !v)}
              >
                <Chevron aria-hidden />
              </Button>
            ) : (
              <span className="size-9 shrink-0" aria-hidden />
            )}
            <span className="max-w-64 truncate" title={name}>
              {name}
            </span>
          </div>
        </td>
        <Counts row={campaign} />
      </tr>
      {open &&
        campaign.ads.map((ad) => (
          <tr key={ad.key} data-testid="ad-row" className="bg-muted/30">
            <td className="px-3 py-2">
              <span className="block max-w-64 truncate pl-11" title={ad.name ?? undefined}>
                {ad.name ?? "Iklan tanpa nama"}
              </span>
            </td>
            <Counts row={ad} />
          </tr>
        ))}
    </Fragment>
  );
}

/** Campaigns, each expanding to its ads. Scrolls sideways inside its card on a phone. */
export function AdsTable({ campaigns }: { campaigns: AdsCampaign[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b text-muted-foreground">
          <tr>
            <th className={TH}>Kampanye / Iklan</th>
            <th className={cn(TH, "text-right")}>Kunjungan</th>
            <th className={cn(TH, "text-right")}>Keranjang</th>
            <th className={cn(TH, "text-right")}>Dibayar</th>
            <th className={cn(TH, "text-right")}>Omzet</th>
            <th className={cn(TH, "text-right")}>Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {campaigns.map((campaign) => (
            <CampaignRows key={campaign.key} campaign={campaign} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
