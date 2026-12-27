# Kota Dzaky

Versi website yang bisa dimainkan ada di folder `web/`. Versi Unreal Engine 5.4 tetap tersedia sebagai scaffold alternatif di root project.

## Website

Jalankan server statis dari folder `web/` (contoh: `python3 -m http.server 8000`), lalu buka `http://localhost:8000`. Situs memuat Three.js dari CDN, jadi browser memerlukan internet.

Situs publik: https://wongigir65-gif.github.io/kota-dzaky/ (deployment otomatis melalui GitHub Pages). Sitemap sudah disertakan agar Google dapat menemukan halaman; proses indeks Google bisa memerlukan waktu dan tidak dapat dijamin langsung muncul di hasil pencarian.

Karakter Dzaky dibuat secara prosedural dengan gaya chibi berdasarkan referensi: rambut hitam berkuncir, wajah tersenyum dengan pipi merah muda, kaus hitam bergaris oranye-kuning, celana gelap, dan sepatu putih.

## Versi Unreal Engine

Scaffold game eksplorasi orang-ketiga untuk Unreal Engine 5.4. Kota dibuat otomatis dari mesh dasar engine saat game dimulai; tidak memerlukan paket aset tambahan.

## Menjalankan

1. Buka `KotaDzaky.uproject` dengan Unreal Engine 5.4 atau yang lebih baru.
2. Izinkan Unreal membuat file proyek C++ jika diminta, lalu compile modul `KotaDzaky`.
3. Tekan Play. Kota, lampu jalan, kabut, hujan, dan bangunan akan dibuat otomatis.

## Kontrol

- `W`, `A`, `S`, `D`: berjalan; mouse: memutar kamera di sekitar Dzaky.
- `1`: siang, `2`: sore, `3`: malam.
- `F`: nyalakan/matikan kabut.
- `R`: nyalakan/matikan hujan.

Kota berisi warung, rumah Dzaky, rumah warga/NPC, minimarket, Kopdes, bengkel, persimpangan, lampu jalan, aspal gelap mengilap, kabut, rintik hujan, dan efek uap sederhana di warung/bengkel. Untuk tampilan sinematik terbaik, aktifkan Lumen dan atur kualitas bayangan/volumetrik sesuai GPU di Project Settings.
