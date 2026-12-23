import { InfoNote } from "@mono/ui";

/** "Mode uji": shown on the overview and where it matters (Pembayaran, Pengiriman). */
export function SandboxNote() {
  return (
    <InfoNote
      type="warning"
      title="Mode uji"
      description="Toko ini untuk uji coba: pembayaran dan pengiriman hanya simulasi. Transfer bank dan COD mati, toko tidak tampil di mall. Hubungi Omza untuk mematikannya."
    />
  );
}
