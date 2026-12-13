# Senja di Danau Kaca

Game memancing santai di tepi danau saat matahari terbenam. Dibuat dengan HTML5 canvas dan JavaScript murni (tanpa dependensi) untuk kompetisi make.fun.

![Sampul](screenshots/1-cover.jpg)

## Cara main

1. **Lempar** – tahan tombol untuk mengisi tenaga, lepas untuk melempar umpan ke danau.
2. **Sentak** – saat pelampung tenggelam dan tanda STRIKE muncul, tekan tepat waktu untuk mengaitkan ikan.
3. **Gulung** – baca perilaku ikan di meter ketegangan. Saat ikan *tenang*, tahan tombol untuk menggulung. Saat ikan *berontak*, lepas tombol supaya tali tidak putus.
4. **Jual & upgrade** – penuhi target koin harian, jual isi keranjang di warung, lalu beli joran, umpan, dan perahu untuk membuka spot baru (Teluk Teratai dan Palung Kaca) serta ikan yang lebih langka.

Ada 10 spesies ikan dari yang umum sampai legendaris. Rekor bobot tiap spesies tercatat di Log.

## Kontrol

| Aksi | Kontrol |
| --- | --- |
| Lempar / sentak / gulung | Klik kiri (tahan) atau `Spasi` |
| Pilih umpan | `1`, `2`, `3` |
| Ganti spot | `←` `→` atau `A` `D` |
| Warung | `S` |
| Log tangkapan | `L` |
| Bantuan | `H` |
| Bisu / suara | `M` |
| Tutup panel | `Esc` |

## Menjalankan

```sh
node serve.ts --port 8080   # lalu buka http://127.0.0.1:8080
```

Mode tangkapan layar: tambahkan `?shot=cover|fight|log|shop&seed=1` pada URL.

Paket penyerahan dibuat dengan:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Butuh Node 22 atau lebih baru.

## Lisensi

Dirilis di bawah lisensi MIT, lihat [LICENSE](LICENSE).
