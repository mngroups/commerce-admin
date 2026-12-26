import type { GuideTopic } from "../types";

/**
 * Every guide on the Panduan page, in page order. Copy rules: Indonesian, "Anda", one action
 * per step, at most 7 steps; screen labels in curly quotes exactly as on screen (a test checks
 * them against the source). When a screen's label or flow changes, change its guide here.
 */
export const GUIDE_TOPICS: GuideTopic[] = [
  // ── Menyiapkan toko ─────────────────────────────────────────────────────────
  {
    id: "mulai",
    section: "setup",
    title: "Mulai jualan",
    summary: "Urutan menyiapkan toko baru sampai siap menerima pesanan.",
    href: "/pengaturan",
    linkLabel: "Pengaturan toko",
    steps: [
      {
        text: "Buka “Pengaturan” → “Toko” → “Profil toko”, lalu isi “Nama toko”.",
        href: "/pengaturan/toko",
      },
      {
        text: "Di “Pembayaran”, hubungkan “Pembayaran online” (Midtrans disarankan; dananya bisa dikembalikan otomatis) atau isi “Rekening transfer” agar pembeli bisa membayar.",
        href: "/pengaturan/pembayaran",
      },
      {
        text: "Toko di masa awal tidak bisa memakai transfer bank. Pakai pembayaran online, lalu setujui pengembalian dana otomatis dengan tombol “Setujui” di halaman yang sama; tanpa itu pembayaran online tidak muncul di toko.",
        href: "/pengaturan/pembayaran",
        saasOnly: true,
      },
      {
        text: "Hubungkan Biteship di “Pengiriman & pesanan”. Wajib untuk toko di masa awal, karena ongkir tidak bisa dihitung tanpanya; toko lain boleh melewati langkah ini.",
      },
      { text: "Tambahkan produk pertama di “Katalog & Stok” → “Produk”.", href: "/produk" },
      {
        text: "Atur tampilan toko di “Pengaturan” → “Tampilan toko”, lalu tekan “Terbitkan”.",
        href: "/tampilan-toko",
      },
      {
        text: "Kalau dibantu tim, tambahkan mereka di “Pengaturan” → “Staf”.",
        href: "/pengaturan/staf",
      },
    ],
    notes: [
      {
        text: "Ada kendala? Tekan “Bantuan” di kanan atas layar, jawab tiga pertanyaan singkat, lalu kirim lewat WhatsApp ke tim dukungan.",
        supportOnly: true,
      },
    ],
  },
  {
    id: "pengaturan-toko",
    section: "setup",
    title: "Pengaturan toko",
    summary: "Profil, rekening, pembayaran online, pengiriman, dan COD toko Anda.",
    href: "/pengaturan",
    linkLabel: "Pengaturan toko",
    steps: [
      {
        text: "Buka “Pengaturan” → “Toko” → “Profil toko”, lalu isi “Nama toko”.",
        href: "/pengaturan/toko",
      },
      {
        text: "Kolom “Domain” di “Profil toko” diisi kalau toko memakai alamat sendiri. Kosongkan untuk memakai alamat bawaan.",
        href: "/pengaturan/toko",
        saasOnly: true,
      },
      {
        text: "Di “Pembayaran” → “Rekening transfer”, pilih bank, lalu isi “Nomor rekening” dan “Nama pemilik rekening”.",
        href: "/pengaturan/pembayaran",
      },
      {
        text: "Untuk pembayaran QRIS, virtual account, dan e-wallet: di “Pembayaran” → “Pembayaran online”, pilih Midtrans atau Xendit, isi kunci dari akun gateway Anda, lalu tekan tombol Hubungkan. Toko baru pakai Midtrans dulu karena dananya bisa dikembalikan otomatis. Toko di masa awal juga harus menyetujui pengembalian dana otomatis: di “Persetujuan pengembalian dana” pada halaman yang sama, centang “Saya sudah membaca dan menyetujui persetujuan ini”, lalu tekan “Setujui”.",
        href: "/pengaturan/pembayaran",
      },
      {
        text: "Untuk ongkir otomatis dan pesan kurir: di “Pengiriman & pesanan”, isi “Kunci API Biteship” dan alamat penjemputan, lalu tekan “Hubungkan Biteship”.",
        href: "/pengaturan/pengiriman",
      },
      {
        text: "Untuk bayar di tempat, nyalakan “Terima COD” di “Bayar di tempat (COD)”, atur “Batas nilai COD”, lalu tekan “Simpan COD”.",
        href: "/pengaturan/pengiriman",
      },
      {
        text: "Di “Pesanan & ongkir”, atur “Batas bayar (jam)” untuk pesanan transfer.",
        href: "/pengaturan/pengiriman",
      },
    ],
    notes: [
      "Uang dari pembayaran online masuk langsung ke akun Xendit atau Midtrans toko Anda.",
      "COD hanya bisa dinyalakan dengan kunci Biteship asli, bukan kunci uji coba.",
      "Tombol “Tarik persetujuan” menghentikan pembayaran online: toko hanya menerima bayar di tempat (COD).",
      "Biteship membatasi pesanan per bulan menurut paketnya (Starter 100, Grow 2.000, Scale 10.000). Isi “Paket” di “Pengiriman & pesanan” supaya Omza memberi tahu saat kuota tinggal 20%. Kalau kuota habis, naikkan paket di dasbor Biteship lalu tekan “Periksa lagi”.",
      { text: "“Lokasi toko” di “Profil toko” diatur oleh tim Omza.", saasOnly: true },
    ],
  },
  {
    id: "tampilan-toko",
    section: "setup",
    title: "Tampilan toko",
    summary: "Mengatur warna, logo, isi halaman depan, dan footer toko online Anda.",
    href: "/tampilan-toko",
    linkLabel: "Tampilan toko",
    steps: [
      { text: "Buka “Pengaturan” → “Tampilan toko”." },
      { text: "Di tab “Tema”, pilih tema, logo, dan warna utama." },
      { text: "Di tab “Beranda”, susun bagian halaman depan, seperti banner dan produk pilihan." },
      { text: "Di tab “Footer”, isi tentang toko dan media sosial." },
      { text: "Cek hasilnya di pratinjau. Perubahan tersimpan otomatis sebagai draf." },
      { text: "Tekan “Terbitkan” agar pembeli melihat tampilan baru." },
    ],
    notes: [
      "Sebelum diterbitkan, pembeli masih melihat versi lama.",
      "“Kembalikan ke versi terbit” membuang draf dan kembali ke versi yang sedang tayang.",
    ],
  },
  {
    id: "paket",
    section: "setup",
    title: "Paket dan batasnya",
    summary: "Melihat paket Omza toko Anda, masa berlakunya, dan batas yang sudah terpakai.",
    href: "/pengaturan/paket",
    linkLabel: "Paket",
    steps: [
      { text: "Buka “Pengaturan” → “Paket”." },
      { text: "Di “Paket kamu”, lihat nama paket, statusnya, dan kapan periodenya berakhir." },
      { text: "Di “Batas paket”, lihat berapa produk dan staf yang sudah terpakai." },
    ],
    notes: [
      "Saat batas tercapai, data lama tetap ada, tetapi tombol tambah baru dinonaktifkan.",
      "Untuk naik paket, hubungi tim Omza.",
    ],
  },
  {
    id: "staf",
    section: "setup",
    title: "Menambah staf",
    summary: "Memberi akses ke orang yang membantu toko, sesuai tugasnya.",
    href: "/pengaturan/staf",
    linkLabel: "Staf",
    steps: [
      { text: "Buka “Pengaturan” → “Staf”, lalu tekan “Tambah staf”." },
      { text: "Isi nama dan email, lalu pilih perannya." },
      { text: "Tekan “Tambah”. Kalau muncul password sementara, berikan kepada staf itu." },
      { text: "Untuk mengubah peran atau menonaktifkan staf, tekan “Lihat detail” pada barisnya." },
      { text: "Untuk menarik akses dari toko yang sedang dibuka, tekan “Cabut akses toko ini”." },
    ],
    notes: [
      "Kolom “Akses” menunjukkan apakah staf bisa membuka “Semua toko” atau hanya “Toko ini”.",
      "Pengelola semua toko bisa menyalakan “Akses semua toko” saat menambah staf, dan memberi akses toko ini lewat “Belum punya akses toko”.",
      "Password sementara hanya tampil sekali. Staf wajib menggantinya saat pertama masuk.",
      "Staf hanya melihat menu yang boleh ia buka.",
      "Jumlah staf dibatasi paket. Anda sendiri ikut dihitung.",
    ],
  },
  {
    id: "tagihan",
    section: "setup",
    title: "Tagihan dari Omza",
    summary: "Melihat dan membayar tagihan langganan dan fee dari Omza.",
    href: "/pengaturan/tagihan",
    linkLabel: "Tagihan",
    steps: [
      { text: "Buka “Pengaturan” → “Tagihan”." },
      { text: "Tekan “Lihat detail” untuk melihat rincian tagihan." },
      { text: "Untuk tagihan yang belum lunas, tekan “Bayar” dan selesaikan pembayaran." },
    ],
    notes: [
      "Status berubah menjadi lunas otomatis setelah pembayaran diterima.",
      "Kalau tombol bayar belum ada, hubungi tim Omza.",
    ],
  },

  // ── Pekerjaan harian ────────────────────────────────────────────────────────
  {
    id: "dashboard",
    section: "daily",
    title: "Membaca Dashboard",
    summary: "Ringkasan pesanan dan pendapatan, plus hal yang perlu ditangani hari ini.",
    href: "/dashboard",
    linkLabel: "Dashboard",
    steps: [
      { text: "Buka “Dashboard”.", href: "/pesanan" },
      {
        text: "Kartu di bagian atas menunjukkan hal yang perlu ditangani, seperti “Menunggu pembayaran”, “Siap dikirim”, dan “Stok menipis”.",
        href: "/pesanan",
      },
      { text: "Tekan kartu itu untuk langsung membuka daftarnya.", href: "/pesanan" },
      {
        text: "Di bawahnya ada jumlah pesanan dan pendapatan hari ini dan bulan ini.",
        href: "/pesanan",
      },
    ],
  },
  {
    id: "pesanan",
    section: "daily",
    title: "Memproses pesanan",
    summary: "Dari pesanan masuk sampai selesai, termasuk COD dan pesan kurir.",
    href: "/pesanan",
    linkLabel: "Pesanan",
    flows: [
      {
        title: "Pesanan bayar di muka",
        statuses: ["pending_payment", "paid", "processing", "shipped", "completed"],
      },
      {
        title: "Pesanan COD",
        statuses: ["awaiting_confirmation", "processing", "shipped", "completed"],
      },
    ],
    steps: [
      { text: "Buka “Penjualan” → “Pesanan”. Pilih tab status untuk menyaring." },
      { text: "Tekan “Lihat detail” pada pesanan." },
      {
        text: "Transfer bank: cek mutasi rekening, lalu tekan “Konfirmasi pembayaran”. Pembayaran online berubah menjadi dibayar sendiri.",
      },
      { text: "COD: tekan “Terima pesanan” atau “Tolak” paling lambat 24 jam." },
      {
        text: "Kirim barang: tekan “Pesan kurir”. Kalau toko belum memakai Biteship, tekan “Kirim pesanan” lalu isi nomor resi.",
      },
      { text: "Setelah paket sampai, pesanan selesai otomatis atau tekan “Selesaikan”." },
    ],
    notes: [
      "Tombol aksi hanya muncul untuk staf yang boleh memproses pesanan.",
      "Pesanan COD yang tidak dijawab dalam 24 jam dibatalkan otomatis. Pesanan COD wajib dikirim lewat “Pesan kurir”.",
      "Paket COD yang ditolak pembeli kembali ke toko. Tekan “Barang sudah diterima” saat barang sampai.",
      "Pesanan transfer yang telat dibayar masih bisa dikonfirmasi dari tab “Kedaluwarsa”, paling lama 7 hari.",
      "Toko di masa awal wajib mengirim lewat “Pesan kurir”. Pesanan yang dilindungi menampilkan batas kirim di “Perlindungan pembeli”; lewat dari itu pesanan dibatalkan dan dana dikembalikan otomatis.",
      "Kalau ada pemberitahuan bahwa toko sedang tidak menerima pesanan, hubungi tim Omza untuk membuka toko lagi.",
    ],
  },
  {
    id: "produk",
    section: "daily",
    title: "Menambah dan mengubah produk",
    summary: "Membuat produk dengan varian, harga, foto, dan kategori.",
    href: "/produk",
    linkLabel: "Produk",
    steps: [
      { text: "Buka “Katalog & Stok” → “Produk”, lalu tekan “Produk baru”." },
      { text: "Isi nama, deskripsi, dan kategori. Status “Aktif” membuat produk tampil di toko." },
      {
        text: "Kalau produk punya ukuran atau warna, tekan “Tambah opsi”, lalu isi harga dan stok tiap varian.",
      },
      { text: "Isi berat dalam gram agar ongkir terhitung benar, lalu tekan “Simpan”." },
      { text: "Di halaman produk yang terbuka, unggah foto dan pilih “Jadikan utama”." },
      { text: "Atur kategori di “Katalog & Stok” → “Kategori”.", href: "/kategori" },
      { text: "Isi “Kategori mall” agar produk bisa tampil di mall Omza.", saasOnly: true },
    ],
    notes: [
      "Produk yang tidak dijual lagi diarsipkan, bukan dihapus, agar riwayat pesanan tetap utuh.",
      "Jumlah produk dibatasi paket.",
    ],
  },
  {
    id: "stok",
    section: "daily",
    title: "Mengatur stok",
    summary: "Menemukan stok yang menipis atau habis, lalu menambah atau mengoreksinya.",
    href: "/stok",
    linkLabel: "Stok",
    steps: [
      { text: "Buka “Katalog & Stok” → “Stok”." },
      { text: "Pilih “Menipis” atau “Habis” untuk melihat yang perlu diisi ulang." },
      { text: "Tekan “Atur stok” pada baris varian." },
      {
        text: "Pilih jenisnya: barang masuk, retur, atau koreksi. Isi jumlah dan catatan, lalu simpan.",
      },
      {
        text: "Untuk melihat semua perubahan stok, buka “Katalog & Stok” → “Riwayat stok”.",
        href: "/riwayat-stok",
      },
    ],
    notes: [
      "Koreksi wajib diberi alasan.",
      "Koreksi memakai angka bertanda: −2 untuk mengurangi, 3 untuk menambah.",
    ],
  },
  {
    id: "voucher",
    section: "daily",
    title: "Membuat voucher",
    summary: "Potongan harga dengan kode, kuota, dan masa berlaku.",
    href: "/voucher",
    linkLabel: "Voucher",
    steps: [
      { text: "Buka “Pemasaran” → “Voucher”, lalu tekan “Voucher baru”." },
      { text: "Isi kode voucher dan pilih potongan dalam persen atau rupiah." },
      { text: "Atur minimal belanja, kuota, batas per pembeli, dan periodenya." },
      { text: "Simpan. Bagikan kodenya ke pembeli." },
      { text: "Untuk menghentikan voucher, tekan “Ubah” lalu matikan “Aktif”." },
    ],
    notes: [
      "Voucher tersedia di paket tertentu. Kalau paket tidak lagi memuat voucher, voucher lama tetap berlaku sampai habis dan hanya bisa dihentikan dengan “Akhiri”.",
    ],
  },
  {
    id: "pelanggan",
    section: "daily",
    title: "Melihat pelanggan",
    summary: "Daftar pembeli, riwayat belanjanya, dan catatan Anda tentang mereka.",
    href: "/pelanggan",
    linkLabel: "Pelanggan",
    steps: [
      { text: "Buka “Pelanggan”. Cari dengan nama, email, atau telepon." },
      { text: "Tekan “Lihat detail” untuk melihat ringkasan dan riwayat pesanan." },
      { text: "Tulis catatan tentang pelanggan itu. Catatan hanya terlihat oleh tim toko." },
      { text: "Untuk mengunduh daftar pelanggan, tekan “Ekspor CSV”." },
    ],
    notes: ["Ekspor hanya untuk staf yang diberi izin."],
  },

  // ── Kelola platform ─────────────────────────────────────────────────────────
  {
    id: "add-ons",
    section: "daily",
    title: "Add-ons: jasa dari tim Omza",
    summary: "Membeli jasa sekali kerja dari tim kami, misalnya setup iklan.",
    href: "/add-ons",
    linkLabel: "Add-ons",
    steps: [
      { text: "Buka “Add-ons”." },
      { text: "Pilih jasa, lalu tekan “Pesan sekarang”." },
      { text: "Isi data yang diminta, lalu tekan “Pesan & bayar”." },
      { text: "Selesaikan pembayaran di halaman yang terbuka." },
      { text: "Pantau statusnya di “Riwayat pembelian”." },
    ],
    notes: [
      "Tim kami mulai bekerja setelah pembayaran diterima, lalu menghubungi Anda lewat WhatsApp.",
      "Belum sempat bayar? Buka pembeliannya dan tekan “Bayar”. Pembelian yang tidak dibayar dalam 14 hari dibatalkan otomatis.",
      "Budget iklan dibayar langsung ke platform iklan, tidak termasuk harga jasa.",
    ],
  },
  {
    id: "platform-toko",
    section: "platform",
    title: "Daftar toko dan paketnya",
    summary: "Membuat toko baru, memasang paket, dan mengatur fee mall per toko.",
    href: "/platform/toko",
    linkLabel: "Daftar toko",
    steps: [
      {
        text: "Buka “Platform” → “Daftar toko”, tekan “Toko baru”, lalu pilih “Organisasi” (satu organisasi boleh punya banyak toko) dan “Paket”, dan isi nama toko.",
      },
      {
        text: "Isi “Email pemilik (opsional)” dan “Nama pemilik” jika klien perlu masuk sendiri. Password sementaranya tampil sekali: salin dan berikan ke klien.",
      },
      {
        text: "Buka halaman toko lewat “Lihat detail”. Toko baru masih disiapkan: di kartu langganan, tekan “Buat tagihan setup”, lalu terbitkan drafnya di “Tagihan toko”.",
      },
      {
        text: "Setelah toko siap, tekan “Buka toko”. Kalau setup belum lunas, centang “Buka walau setup belum lunas”.",
      },
      {
        text: "Untuk toko yang belum punya paket, tekan “Mulai langganan”. Untuk mengganti paket nanti, tekan “Ganti paket”.",
      },
      { text: "Untuk fee mall khusus toko itu, tekan “Ubah fee mall”." },
      { text: "Atur lokasi layanan toko dengan “Ubah lokasi”." },
    ],
    notes: [
      "Uji coba berlaku satu bulan, dihitung sejak toko dibuka. Toko dalam Mode uji tidak bisa dibuka.",
      "Di halaman toko, kartu “Pemilik” dipakai untuk “Tambah pemilik” atau “Cabut” aksesnya.",
    ],
  },
  {
    id: "platform-tagihan",
    section: "platform",
    title: "Tagihan toko",
    summary: "Membuat, menerbitkan, dan membatalkan tagihan bulanan ke toko.",
    href: "/platform/tagihan",
    linkLabel: "Tagihan toko",
    steps: [
      { text: "Buka “Platform” → “Tagihan toko”." },
      { text: "Draf dibuat otomatis tiap tanggal 1. Tekan “Buat draf” untuk membuatnya sekarang." },
      { text: "Buka draf, periksa barisnya, dan tambah “Tambah penyesuaian” bila perlu." },
      { text: "Tekan “Terbitkan”. Toko menerima email berisi link pembayaran." },
      { text: "Kalau link pembayaran gagal dibuat, tekan “Terbitkan ulang”." },
      { text: "Tagihan yang salah dibatalkan dengan “Batalkan tagihan”." },
    ],
    notes: [
      "Tagihan jatuh tempo 14 hari setelah terbit.",
      "Telat lebih dari 7 hari: toko menunggak dan keluar dari mall. Lebih dari 30 hari: toko ditangguhkan.",
    ],
  },
  {
    id: "platform-tema",
    section: "platform",
    title: "Tema toko",
    summary: "Mengimpor tema khusus, mencobanya, lalu memberikannya ke toko.",
    href: "/platform/tema",
    linkLabel: "Tema toko",
    steps: [
      { text: "Buka “Platform” → “Tema toko”, lalu tekan “Impor tema”." },
      { text: "Pilih file tema, lalu lihat dulu di toko sebelum menyimpan." },
      { text: "Simpan. Impor ulang tema yang sama menjadi versi berikutnya." },
      { text: "Buka tema itu, pilih toko di “Beri akses ke”, lalu tekan “Beri akses”." },
      { text: "Untuk menarik kembali, tekan “Cabut akses”." },
    ],
  },
];
