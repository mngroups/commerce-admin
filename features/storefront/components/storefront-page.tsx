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
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ListError } from "@/components/list-states";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";

import { type EditorErrors, useConfigEditor } from "../hooks/use-config-editor";
import { usePublish, useSaveDraft, useStorefront } from "../hooks/use-storefront";
import type { StorefrontPageData } from "../schema";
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
      <div data-testid="storefront-skeleton" className="grid gap-6 md:grid-cols-[420px_1fr]">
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

function StorefrontEditor({ data }: { data: StorefrontPageData }) {
  const { view, store, media } = data;
  const editor = useConfigEditor(view.draft);
  const [errors, setErrors] = useState<EditorErrors>({});
  const [tab, setTab] = useState<Tab>("tema");
  const [confirming, setConfirming] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const saveDraft = useSaveDraft();
  const publish = usePublish();
  const { dirty } = editor;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Validates, then saves; false when nothing was saved. */
  async function save(): Promise<boolean> {
    const res = editor.validate();
    if (!res.ok) {
      setErrors(res.errors);
      const [key, message] = Object.entries(res.errors)[0];
      setTab(tabOf(key));
      toast.error(`Periksa isian: ${message}`);
      return false;
    }
    try {
      const saved = await saveDraft.mutateAsync(res.config);
      editor.markSaved(saved.draft);
      setErrors({});
      setReloadKey((k) => k + 1);
      return true;
    } catch {
      return false; // the hook already showed the API's message
    }
  }

  async function confirmPublish() {
    if (dirty && !(await save())) return setConfirming(false);
    try {
      await publish.mutateAsync(undefined);
    } finally {
      setConfirming(false);
    }
  }

  const busy = saveDraft.isPending || publish.isPending;
  const unpublished = dirty || JSON.stringify(view.draft) !== JSON.stringify(view.published);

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
          <Button variant="outline" size="sm" disabled={!dirty || busy} onClick={() => save()}>
            Simpan draf
          </Button>
          <Button size="sm" disabled={busy} onClick={() => setConfirming(true)}>
            Terbitkan
          </Button>
        </div>
      </PageHeader>

      <p className="text-sm text-muted-foreground">
        {view.published_at
          ? `Terakhir diterbitkan ${formatDateTime(view.published_at)}`
          : "Belum pernah diterbitkan"}
        {view.published_at && unpublished && " · Ada perubahan yang belum diterbitkan"}
      </p>
      {!store && <p className="text-sm text-muted-foreground">Alamat toko belum dikonfigurasi</p>}

      <div className="grid min-w-0 gap-6 md:grid-cols-[420px_1fr]">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="min-w-0">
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
        description="Pengunjung toko akan langsung melihat perubahan ini."
        confirmLabel="Terbitkan"
        onConfirm={() => confirmPublish()}
        loading={busy}
      />
    </div>
  );
}
