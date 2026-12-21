"use client";

import {
  Button,
  DynamicModal,
  PageHeader,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@mono/ui";
import { ExternalLink, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ListError } from "@/components/list-states";
import { LocalDateTime } from "@/components/local-time";
import { toast } from "@/lib/toast";

import { isUnfilled } from "../helpers/section-defaults";
import { useAutosave } from "../hooks/use-autosave";
import { useConfigEditor } from "../hooks/use-config-editor";
import { usePublish, useStorefront } from "../hooks/use-storefront";
import { SECTION_LABELS, type StorefrontPageData } from "../schema";
import { DomainTab } from "./domain-tab";
import { FooterTab } from "./footer-tab";
import { HomeTab } from "./home-tab";
import { PreviewPane } from "./preview-pane";
import { ThemeTab } from "./theme-tab";

type Tab = "tema" | "beranda" | "footer" | "domain";

/** The tab an error key lives on: theme and brand on Tema, footer on Footer, sections on Beranda. */
function tabOf(key: string): Tab {
  if (key === "theme" || key === "brand") return "tema";
  if (key === "footer") return "footer";
  return "beranda";
}

export function StorefrontPage() {
  const { data, isPending, isError, refetch } = useStorefront();
  let body: React.ReactNode;
  if (isPending) {
    body = (
      <div
        data-testid="storefront-skeleton"
        className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]"
      >
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl max-md:hidden" />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat tampilan toko" onRetry={() => refetch()} />;
  } else {
    return <StorefrontEditor data={data} />;
  }
  return (
    <div className="min-w-0 space-y-6">
      <PageHeader title="Tampilan toko" linkComponent={Link} />
      {body}
    </div>
  );
}

const LEAVE_PROMPT = "Ada perubahan yang belum tersimpan. Tinggalkan halaman ini?";

function StorefrontEditor({ data }: { data: StorefrontPageData }) {
  const { view, store, media } = data;
  const editor = useConfigEditor(view.draft);
  const [tab, setTab] = useState<Tab>("tema");
  const [confirming, setConfirming] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [reverting, setReverting] = useState(false);
  /** Remounts the tabs after a revert: they keep typed text of their own. */
  const [revision, setRevision] = useState(0);
  const { status, flush } = useAutosave(editor, () => setReloadKey((k) => k + 1));
  const publish = usePublish();
  const { dirty } = editor;
  const { errors } = editor.savable();
  const [firstError] = Object.entries(errors);
  /** Waiting will not save these; anything else is saved on the way out. */
  const stuck = dirty && (status === "failed" || firstError !== undefined);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // older Safari only prompts when this is set
    };
    // Client-side navigation (sidebar, next/link) never fires beforeunload: ask first. Capture
    // phase on document runs before React's root listener, so a refusal stops next/link too.
    const guard = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download"))
        return;
      if (!stuck) return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin || to.pathname === window.location.pathname) return;
      if (!window.confirm(LEAVE_PROMPT)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guard, true);
    };
  }, [dirty, stuck]);

  async function confirmPublish() {
    const res = editor.validate();
    if (!res.ok) {
      const [key, message] = Object.entries(res.errors)[0];
      setTab(tabOf(key));
      toast.error(`Periksa isian: ${message}`);
      return setConfirming(false);
    }
    try {
      if (await flush()) await publish.mutateAsync(undefined);
    } catch {
      // the hook already showed the API's message
    } finally {
      setConfirming(false);
    }
  }

  function revert() {
    if (view.published) editor.replaceAll(view.published);
    setRevision((n) => n + 1);
    setReverting(false);
  }

  const unpublished = dirty || JSON.stringify(view.draft) !== JSON.stringify(view.published);

  const unseen = editor.config.home.sections
    .filter((s) => s.visible && isUnfilled(s, editor.config))
    .map((s) => SECTION_LABELS[s.type]);

  const saveLine = () => {
    if (status === "failed") return "Draf gagal disimpan.";
    if (firstError) return `Perubahan belum tersimpan: ${firstError[1]}`;
    return status === "saving" || editor.unsaved ? "Menyimpan draf…" : "Draf tersimpan otomatis";
  };

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Tampilan toko"
        subtitle="Atur tema, beranda, dan footer toko online Anda"
        linkComponent={Link}
      >
        <div className="flex flex-wrap gap-2">
          {store && (
            <Button variant="outline" size="sm" asChild>
              <a href={store.public_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                Lihat toko
              </a>
            </Button>
          )}
          {view.published && unpublished && (
            <Button variant="outline" size="sm" onClick={() => setReverting(true)}>
              <Undo2 aria-hidden />
              Kembalikan ke versi terbit
            </Button>
          )}
          <Button size="sm" disabled={publish.isPending} onClick={() => setConfirming(true)}>
            Terbitkan
          </Button>
        </div>
      </PageHeader>

      <p className="text-sm text-muted-foreground">
        {view.published_at ? (
          <>
            Terakhir diterbitkan <LocalDateTime iso={view.published_at} />
          </>
        ) : (
          "Belum pernah diterbitkan"
        )}
        {view.published_at && unpublished && " · Ada perubahan yang belum diterbitkan"}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <p role="status" className={stuck ? "text-destructive" : "text-muted-foreground"}>
          {saveLine()}
        </p>
        {status === "failed" && (
          <Button variant="outline" size="sm" onClick={() => void flush()}>
            Coba lagi
          </Button>
        )}
      </div>
      {!store && <p className="text-sm text-muted-foreground">Alamat toko belum dikonfigurasi</p>}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Tabs
          key={revision}
          value={tab}
          onValueChange={(v) => setTab(v as Tab)}
          className="min-w-0"
        >
          <TabsList className="w-full">
            <TabsTrigger value="tema">Tema</TabsTrigger>
            <TabsTrigger value="beranda">Beranda</TabsTrigger>
            <TabsTrigger value="footer">Footer</TabsTrigger>
            <TabsTrigger value="domain">Domain</TabsTrigger>
          </TabsList>
          <TabsContent value="tema">
            <ThemeTab editor={editor} view={view} media={media} />
          </TabsContent>
          <TabsContent value="beranda">
            <HomeTab editor={editor} errors={errors} media={media} />
          </TabsContent>
          <TabsContent value="footer">
            <FooterTab editor={editor} />
          </TabsContent>
          <TabsContent value="domain">
            <DomainTab data={data} />
          </TabsContent>
        </Tabs>
        <PreviewPane origin={store?.preview_origin ?? null} reloadKey={reloadKey} />
      </div>

      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Terbitkan tampilan toko?"
        description={`Pengunjung toko akan langsung melihat perubahan ini.${
          unseen.length > 0
            ? ` Belum diisi, jadi tidak tampil ke pembeli: ${unseen.join(", ")}.`
            : ""
        }`}
        confirmLabel="Terbitkan"
        onConfirm={() => confirmPublish()}
        loading={publish.isPending || status === "saving"}
      />
      <DynamicModal
        open={reverting}
        onOpenChange={setReverting}
        title="Kembalikan ke versi terbit?"
        description="Semua perubahan sejak terakhir diterbitkan akan hilang dari draf."
        confirmLabel="Kembalikan"
        variant="danger"
        onConfirm={revert}
      />
    </div>
  );
}
