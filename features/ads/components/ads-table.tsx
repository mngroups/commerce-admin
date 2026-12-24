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
// First column stays put while the rest scrolls sideways; the right edge reads via a hairline + shadow.
const STICKY =
  "sticky left-0 z-10 max-w-40 max-md:border-r max-md:shadow-[2px_0_4px_-2px_rgb(0_0_0/0.12)] md:max-w-none";
const NUM = "text-right tabular-nums";

type Row = Pick<
  AdsAd,
  "sessions" | "add_to_cart" | "paid_orders" | "revenue" | "spend" | "roas" | "ads_manager_url"
>;

const ROAS = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatRoas = (roas: number | null) => (roas === null ? "–" : ROAS.format(roas));

function Counts({ row, cost }: { row: Row; cost: boolean }) {
  return (
    <>
      <td className={cn(TD, NUM)}>{formatCount(row.sessions)}</td>
      <td className={cn(TD, NUM)}>{formatCount(row.add_to_cart)}</td>
      <td className={cn(TD, NUM)}>{formatCount(row.paid_orders)}</td>
      <td className={cn(TD, NUM)}>{formatRupiah(row.revenue)}</td>
      {cost && (
        <>
          <td className={cn(TD, NUM)}>{row.spend === null ? "–" : formatRupiah(row.spend)}</td>
          <td className={cn(TD, NUM)}>{formatRoas(row.roas)}</td>
        </>
      )}
      <td className={cn(TD, "pr-4 text-right")}>
        {row.ads_manager_url && (
          <Button asChild size="sm" variant="outline" className="min-h-9">
            <a
              href={row.ads_manager_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka di Ads Manager"
            >
              Ads Manager
              <ExternalLink aria-hidden />
            </a>
          </Button>
        )}
      </td>
    </>
  );
}

function CampaignRows({ campaign, cost }: { campaign: AdsCampaign; cost: boolean }) {
  const [open, setOpen] = useState(false);
  const name = campaign.name ?? "Kampanye tanpa nama";
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <Fragment>
      <tr data-testid="campaign-row">
        <td className={cn("bg-card px-3 py-2 font-medium", STICKY)}>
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
            <span className="max-w-24 min-w-0 truncate md:max-w-48" title={name}>
              {name}
            </span>
          </div>
        </td>
        <Counts row={campaign} cost={cost} />
      </tr>
      {open &&
        campaign.ads.map((ad) => (
          <tr key={ad.key} data-testid="ad-row" className="bg-muted/30">
            <td
              className={cn(
                "bg-[color-mix(in_oklab,var(--color-muted)_30%,var(--color-card))] px-3 py-2",
                STICKY
              )}
            >
              <span
                className="block max-w-32 truncate pl-11 md:max-w-48"
                title={ad.name ?? undefined}
              >
                {ad.name ?? "Iklan tanpa nama"}
              </span>
            </td>
            <Counts row={ad} cost={cost} />
          </tr>
        ))}
    </Fragment>
  );
}

/** Campaigns, each expanding to its ads. Scrolls sideways inside its card on a phone. */
export function AdsTable({
  campaigns,
  cost = false,
}: {
  campaigns: AdsCampaign[];
  /** Show Biaya and ROAS (the report carries Meta cost). */
  cost?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b text-muted-foreground">
          <tr>
            <th className={cn(TH, STICKY, "bg-card")}>Kampanye / Iklan</th>
            <th className={cn(TH, "text-right")}>Kunjungan</th>
            <th className={cn(TH, "text-right")}>Keranjang</th>
            <th className={cn(TH, "text-right")}>Dibayar</th>
            <th className={cn(TH, "text-right")}>Omzet</th>
            {cost && (
              <>
                <th className={cn(TH, "text-right")}>Biaya</th>
                <th className={cn(TH, "text-right")}>ROAS</th>
              </>
            )}
            <th className={cn(TH, "pr-4 text-right")}>Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {campaigns.map((campaign) => (
            <CampaignRows key={campaign.key} campaign={campaign} cost={cost} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
