"use client";

import { Button, Input, PageHeader } from "@mono/ui";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useCanOpen } from "@/features/app-shell/hooks/use-can-open";
import { useSingleShop } from "@/features/shop/shop-context";
import { useSupport } from "@/features/support/support-context";

import { GUIDE_SECTIONS } from "../content/sections";
import { GUIDE_TOPICS } from "../content/topics";
import { matchTopic, visibleSections } from "../visible";
import { GuideTopicCard } from "./guide-topic-card";

/**
 * Panduan: the guides this user may read, by job. A `#topic` in the URL opens and scrolls to
 * that guide; a search opens every guide it matches.
 */
export function GuidePage() {
  const canOpen = useCanOpen();
  const singleShop = useSingleShop();
  const support = useSupport() !== null;
  const sections = visibleSections(GUIDE_SECTIONS, GUIDE_TOPICS, canOpen, singleShop, support);
  const visibleIds = sections.flatMap((s) => s.topics.map((t) => t.id)).join(" ");

  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const ids = new Set(visibleIds.split(" "));
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!ids.has(id)) return;
      setOpenIds((prev) => new Set(prev).add(id));
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [visibleIds]);

  const searching = query.trim() !== "";
  const shown = sections
    .map((s) => ({ ...s, topics: s.topics.filter((t) => matchTopic(t, query)) }))
    .filter((s) => s.topics.length > 0);

  const setOpen = (id: string, open: boolean) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-2">
        <PageHeader
          title="Panduan"
          subtitle="Langkah singkat untuk setiap pekerjaan di Omza."
          linkComponent={Link}
        />
        <p className="text-sm text-muted-foreground">
          Yang tampil hanya panduan untuk layar yang bisa Anda buka.
        </p>
      </div>
      {sections.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
          Belum ada panduan untuk akses Anda.
        </p>
      ) : (
        <Input
          type="search"
          aria-label="Cari panduan"
          placeholder="Cari panduan"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {sections.length === 0 ? null : shown.length === 0 ? (
        <div className="space-y-3 rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Tidak ada panduan yang cocok.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setQuery("")}>
            Hapus pencarian
          </Button>
        </div>
      ) : (
        shown.map((section) => (
          <section key={section.id} aria-labelledby={`guide-${section.id}`} className="space-y-3">
            <div>
              <h2 id={`guide-${section.id}`} className="text-lg font-semibold">
                {section.title}
              </h2>
              <p className="text-sm text-muted-foreground">{section.hint}</p>
            </div>
            {section.topics.map((topic) => (
              <GuideTopicCard
                key={topic.id}
                topic={topic}
                open={searching || openIds.has(topic.id)}
                onOpenChange={(open) => setOpen(topic.id, open)}
              />
            ))}
          </section>
        ))
      )}
    </div>
  );
}
