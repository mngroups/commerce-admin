# End-to-end walkthrough (admin)

A manual check of the back-office against the real `commerce-api`, Postgres, S3 storage and the dev issuer. It complements `commerce-api/docs/e2e-walkthrough.md`, which covers the buyer side. It was last run on 2026-12-10, and every step passed.

## Start the stack

In `commerce-api` (see its walkthrough for details):

```bash
docker compose up -d postgres            # and S3 storage: see "Storage" below
pnpm db:migrate && pnpm seed:demo        # Toko Contoh, slug `contoh`, voucher HEMAT10
pnpm build
pnpm dev:issuer &                        # :9000, owner/owner123, staff/staff123, operator/operator123
node --env-file=.env dist/server.js &    # PORT=8090
node --env-file=.env dist/jobs/worker.js &
```

In `commerce-admin`:

```bash
pnpm build
API_BASE_URL=http://localhost:8090 AUTH_MODE=credentials AUTH_PORTAL_URL=http://localhost:9000 \
MEDIA_BASE_URL=http://localhost:9012/monexa-dev SINGLE_SHOP=false pnpm start -p 3100
```

Ports 8080 and 9002 belong to other apps on the machine this was run on. Stop a server only by its LISTEN pid: `kill $(lsof -tiTCP:3100 -sTCP:LISTEN)`.

### Storage

Product photos upload straight from the browser to S3 with a presigned **POST**, so the bucket needs:

- CORS that allows `POST` from the admin origin;
- public read on objects, because the admin shows `MEDIA_BASE_URL/<key>`.

`commerce-api`'s compose file publishes MinIO on 9002, and the `minio/minio` image could not be pulled. This run used `rustfs/rustfs` on 9012 instead. The API ran with `S3_ENDPOINT=http://localhost:9012` and `MEDIA_BASE_URL=http://localhost:9012/monexa-dev` set in the shell; environment variables win over `--env-file`. The bucket `monexa-dev` got a public-read policy and CORS for `POST, PUT, GET, HEAD` from `http://localhost:3100`.

## Owner flow

Log in as `owner` / `owner123`.

| #   | Step                                                                                                                                                                                                      | Expected result                                                                                                                                                                                                                                                                                             | Result                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1   | Open the dashboard.                                                                                                                                                                                       | The tiles match `GET /v1/dashboard`: orders today, awaiting payment, ready to ship, revenue this month, revenue per channel.                                                                                                                                                                                | Pass                       |
| 2   | Produk → Produk baru: "Kemeja Flanel Ñandú E2E", status Aktif, option Ukuran with M and L, SKU FLN-M/FLN-L, stock 10 and 5. Save. On the product, upload two photos and click "Jadikan utama" on photo 2. | The product opens at `/produk/<id>`. Both photos show. Photo 2 moves first, and its URL answers 200 `image/png`.                                                                                                                                                                                            | Pass                       |
| 3   | "Atur stok FLN-M" → Koreksi, −1, note "Barang rusak". Then "Riwayat stok FLN-M".                                                                                                                          | Toast "Stok diperbarui". The history shows "Koreksi −1 · dev-owner · Barang rusak" above "Masuk +10".                                                                                                                                                                                                       | Pass                       |
| 4   | Place an order through the Store API: steps 2–4 of the API walkthrough, with a new buyer email, because HEMAT10 allows one use per buyer.                                                                 | `INV/<yymmdd>/0001`, total Rp 235.500, `pending_payment`.                                                                                                                                                                                                                                                   | Pass                       |
| 5   | Click the dashboard tile "Menunggu pembayaran". Open the order with "Lihat detail", click "Konfirmasi pembayaran", then "Konfirmasi".                                                                     | The tile opens `/pesanan?status=pending_payment` with that tab selected. The dialog reads "Pastikan transfer Rp 235.500 sudah masuk". After confirming, the status is Dibayar. The timeline adds "Menjadi Dibayar · Penjual". Pembukuan shows Penjualan Rp 245.000, Diskon −Rp 24.500 and Ongkir Rp 15.000. | Pass (after the fix below) |
| 6   | "Kirim pesanan": the courier is prefilled. Set JNE / JNE0012345, then click "Selesaikan".                                                                                                                 | Toasts "Pesanan dikirim" and "Pesanan selesai". The status is Selesai, the tracking number shows, and no action button is left.                                                                                                                                                                             | Pass                       |
| 7   | Voucher → Voucher baru: `natal25`, 25%, maks 50.000, kuota 100.                                                                                                                                           | The list shows NATAL25, "25% maks Rp 50.000", "0 / 100", the period from today to +30 days, and Aktif.                                                                                                                                                                                                      | Pass                       |
| 8   | Pelanggan: open the buyer, save a note with leading and trailing spaces, reload. Then click "Ekspor CSV".                                                                                                 | The note is kept, trimmed. The download is `pelanggan.csv`, starts with a UTF-8 BOM and has an Indonesian header row (Nama, Email, Telepon, …).                                                                                                                                                             | Pass                       |
| 9   | Pengaturan: set the bank to Mandiri / 1370012345678 and the payment window to 48 hours, then reload.                                                                                                      | Both values are kept. The staff section links to `/pengaturan/staf`.                                                                                                                                                                                                                                        | Pass                       |
| 10  | Log in as `staff` / `staff123`. Open `/pengaturan`, `/voucher`, `/pelanggan` and `/platform/toko` directly.                                                                                               | The menu shows only Dashboard, Penjualan and Katalog & Stok. Each direct URL shows "Akses dibatasi". `/pesanan` opens.                                                                                                                                                                                      | Pass                       |
| 11  | Restart the admin with `SINGLE_SHOP=true`.                                                                                                                                                                | Pengaturan has no Domain field, and the menu has no "Daftar toko". `/platform/toko` answers 404 for `operator`, who has `platform.shop:manage`; owner and staff get "Akses dibatasi" from the route gate first.                                                                                             | Pass                       |

## Screenshots

`docs/screenshots/` is gitignored. Running `sweep.mjs` (Playwright) regenerates it as `<width>-<name>.png` for widths 390, 1440 and 1920:

- **Pages:** dashboard, pesanan, pesanan-pending, pesanan-selesai, produk, produk-baru, produk-detail, kategori, stok, pelanggan, pelanggan-detail, voucher, pengaturan, platform-toko (as operator).
- **Modals:** modal-konfirmasi, modal-batal-unpaid, modal-kirim, modal-batal-paid, modal-voucher-baru, modal-voucher-ubah, modal-kategori, modal-stok, modal-arsip, modal-toko-baru.

The sweep checks every screen and modal:

- no horizontal scroll at any width;
- no visible control outside the 390 px viewport;
- the content column stays within `max-w-7xl` at 1920 px.

None was found. The only controls outside the viewport were Radix Switch's hidden checkboxes (aria-hidden, opacity 0, no pointer events).

## Findings from the 2026-12-10 run

- **Fixed.** Pembukuan showed a discount as "Rp -24.500", while Ringkasan showed "−Rp 24.500". `formatRupiah` now puts the minus sign before "Rp".
- **Environment, not app.** Photo upload failed until the bucket's CORS allowed `POST`, which the presigned upload uses.

## Payment gateway (Xendit)

Run on 2026-12-11 against a local fake Xendit, not the real sandbox. Extra setup on top of [Start the stack](#start-the-stack):

- In `commerce-api`, run `pnpm dev:fake-xendit`. It listens on port 9020. Every key works except `xnd_bad`.
- Start the API with these variables:
  - `PAYMENT_CREDENTIALS_KEY`: 32 random bytes, base64. Generate it with `openssl rand -base64 32`.
  - `XENDIT_BASE_URL=http://localhost:9020`
  - `PUBLIC_API_URL=http://localhost:8090`
- After connecting, point the fake at the webhook URL shown on the card:

  ```sh
  curl -X POST localhost:9020/_fake/config \
    -H 'content-type: application/json' \
    -d '{"webhook_url":"<URL webhook>","callback_token":"cb-e2e"}'
  ```

The store checkouts go through the Store API (`/store/v1`): cart, add item, `shipping/quote`, then checkout with `shop_id`.

| #   | Step                                                                                                                                                                | Expected                                                                                                                                                                                                                                 | Result                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | Pengaturan → Pembayaran online: connect with secret key `xnd_bad`.                                                                                                  | Toast "Kunci API Xendit tidak valid". Nothing is saved.                                                                                                                                                                                  | Pass                                      |
| 2   | Connect with any other key and token `cb-e2e`.                                                                                                                      | Toast "Xendit terhubung". The card shows "Terhubung sejak", the webhook URL `…/store/v1/payments/webhook/xendit/<account id>` with "Salin URL", and the amber "Belum ada webhook masuk" box.                                             | Pass                                      |
| 3   | Check out one item from Toko Contoh.                                                                                                                                | `payment.method` is `xendit` and `payment.url` points to the fake's pay page.                                                                                                                                                            | Pass                                      |
| 4   | Open the URL and press "Bayar (simulasi)", with the callback box checked.                                                                                           | The fake shows "callback → 200". In the admin, the order is Dibayar and its history reads "Sistem · xendit". Pembukuan lists Penjualan, Ongkir and "Biaya payment gateway −Rp 3.300". The card now reads "Webhook terakhir diterima: …". | Pass                                      |
| 5   | Stop the fake by its LISTEN pid, then check out.                                                                                                                    | The checkout still succeeds (201), with `payment.url: null`.                                                                                                                                                                             | Pass                                      |
| 6   | Restart the fake, configure it again, then call `POST /store/v1/orders/<status_token>/pay`.                                                                         | 200, with a new `payment.url` for the same order.                                                                                                                                                                                        | Pass                                      |
| 7   | Pay that link with the callback box unchecked. Open the order (Menunggu pembayaran) and press "Periksa pembayaran".                                                 | Toast "Pembayaran diterima". The order is Dibayar.                                                                                                                                                                                       | Pass                                      |
| 8   | Pengaturan → Putuskan, then confirm. Check out again.                                                                                                               | The modal reads "Putuskan Xendit? Kunci disimpan sampai pesanan yang menunggu pembayaran selesai, lalu dihapus." Toast "Xendit diputuskan". The next checkout is `manual_transfer`, with the bank instructions.                          | Pass                                      |
| 9   | **Pending: real Xendit sandbox.** Connect a sandbox key, set the callback URL in the Xendit dashboard (Settings → Callbacks → Invoices paid), then pay one invoice. | The order turns Dibayar from the real callback. The `gateway_fee` amount matches Xendit's fee: the adapter reads `fees_paid_amount` only (no fee entry without it). If it does not match, fix the adapter before going live.             | Not run yet; it does not block the merge. |

Screenshots (`pg-<name>-<width>.png`, at widths 390, 1440 and 1920):

- `card-empty`: the card before connecting;
- `card-connected`: the card after connecting;
- `disconnect-modal`: the Putuskan confirmation modal;
- `order-xendit`: a paid Xendit order.

At every width there was no horizontal scroll, and every card and modal button was inside the viewport.

## Tampilan toko (2026-12-14)

Run against `commerce-api` `main` with the dev issuer, on a separate database seeded with `seed:demo` and `seed:showcase`. The admin ran with `STOREFRONT_HOST_SUFFIX=.omza.mngroup.id`. Log in as `owner` / `owner123` (Toko Contoh, slug `contoh`).

| #   | Step                                                                  | Expected result                                                                                                                                                               | Result |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Pengaturan → Tampilan toko.                                           | Tabs Tema, Beranda, Footer, Domain. "Belum pernah diterbitkan". "Simpan draf" is disabled. The preview iframe points at `https://contoh.omza.mngroup.id/api/preview?token=…`. | Pass   |
| 2   | Tema: pick Elegan and the purple swatch, then "Simpan draf".          | Toast "Draf disimpan". The preview reloads.                                                                                                                                   | Pass   |
| 3   | "Terbitkan" → confirm, then reload.                                   | Toast "Tampilan toko diterbitkan". After reload: "Terakhir diterbitkan <date>", with Elegan still selected.                                                                   | Pass   |
| 4   | Beranda → "Ubah Banner utama" → Gambar penuh → Simpan, with no image. | "Model hero ini membutuhkan gambar", and the sheet stays open.                                                                                                                | Pass   |
| 5   | Beranda → Tambah section → Produk pilihan → Ubah → "Pilih produk".    | The modal lists the shop's active products, with checkboxes.                                                                                                                  | Pass   |

Not checked locally: the preview's rendering and the publish → live storefront revalidation. Both need the storefront on staging to accept a token from the same API (`STOREFRONT_PREVIEW_SECRET`) — check them on staging with a real shop owner.

Screenshots (390, 1440, 1920): each tab, the hero sheet, the product picker and the publish confirm. No horizontal scroll, and the sheet's and modals' buttons stay on screen at 390.

## Paket, Lokasi toko and operator billing (2026-12-15)

Run against the `commerce-api` branch `feat/omza-admin-reads` (the operator reads and plan upgrade hints) with the dev issuer, on a fresh database seeded with `seed:demo`. One draft (Nov 2026) and one overdue issued invoice (Okt 2026) were inserted by SQL, because the draft build skips a trial shop with no mall fees.

| #   | Step                                                                                                           | Expected result                                                                                                                    | Result |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | As `operator`: Daftar toko → "Lihat detail" on Toko Contoh → "Mulai langganan", pick Omza Mulai, Simpan.       | Toast "Paket disimpan". The card shows Omza Mulai, Uji coba, the period end and its fee.                                           | Pass   |
| 2   | "Ganti paket" with the same plan.                                                                              | "Simpan" stays disabled (nothing changed). Picking Omza Tumbuh saves.                                                              | Pass   |
| 3   | "Ubah fee mall" → 2,5 → Simpan.                                                                                | Toast "Fee mall disimpan"; the card reads "2,5 % (khusus; paket 2 %)".                                                             | Pass   |
| 4   | "Ubah lokasi": fill the address, paste "-8.65, 115.216" into Lintang, kode wilayah 51.71.01, radius 5, Simpan. | Bujur fills itself. Toast "Lokasi toko disimpan"; the card shows the address, "-8.650000, 115.216000", 51.71.01 and 5 km.          | Pass   |
| 5   | Tagihan toko → "Buat draf".                                                                                    | Toast "0 dibuat, 0 diperbarui, 1 dilewati" (the trial shop has no fees). The overdue invoice shows under "Lewat jatuh tempo".      | Pass   |
| 6   | Open the draft → "Tambah penyesuaian": "Diskon pembukaan", -20.000 → Tambahkan.                                | The line shows as Penyesuaian −Rp 20.000 with a delete button; the other lines have none.                                          | Pass   |
| 7   | As `owner`: Pengaturan → Paket; Pengaturan (Lokasi toko); Produk baru → Kategori mall.                         | Omza Tumbuh, Uji coba, 2,5 %, "6 / 1000", Domain sendiri Ya. The location is read-only. Kategori mall lists "Fashion › …" options. | Pass   |

Screenshots (390, 1440, 1920): Daftar toko, shop detail, the plan, fee and cancel modals, the location form, Tagihan toko, a draft and an issued invoice modal, Paket, Pengaturan, Produk baru with the Kategori mall sheet. No horizontal scroll and every button on screen at 390; the Tagihan toko status tabs scroll sideways at 390, like the order tabs.
