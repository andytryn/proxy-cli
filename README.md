## proxy-cli

CLI ini adalah tool berbasis **Node.js (CommonJS)** untuk melakukan **cek geolokasi IP** menggunakan layanan publik `ip-api.com` (`http://ip-api.com/json`) dengan dukungan **rotasi proxy otomatis** (HTTP/HTTPS/SOCKS4/SOCKS5) dan tampilan hasil yang informatif di terminal.

### Getting Started

#### 1. Persyaratan

- Node.js versi **18 atau lebih baru**.
- NPM (atau package manager lain yang kompatibel dengan `package.json`).

#### 2. Instalasi dependensi

Di dalam folder proyek:

```bash
npm install
```

> Jika ingin menginstal CLI secara global:
>
> ```bash
> npm install -g .
> ```
>
> Setelah itu Anda dapat menjalankan perintah `proxy-cli` langsung dari terminal.

#### 3. Menjalankan CLI

Jalankan via `node`:

```bash
node index.js geo
```

Atau, jika sudah di-install global:

```bash
proxy-cli geo
```

Secara default, perintah di atas akan:

- Mengambil geolokasi IP publik Anda saat ini via `ip-api.com`.
- Menggunakan rotasi proxy (jika `PROXY_ENABLED=true`) dan menampilkan log seperti:

```text
Mengambil data geolokasi untuk IP publik Anda saat ini...
[GeoProxyScan] [STATS] HTTPS: 0 | HTTP: 0 | SOCKS5: 110 | SOCKS4: 0
[1 / 110] - [SOCKS5] 43.131.9.114:1777
[1 / 110] - [SOCKS5] [SUCCESS] 43.131.9.114:1777
[1 / 110] - [SOCKS5] [INFO] IP: 43.131.9.114 | LOKASI: ... | ISP: ... | Organisasi: ... | AS: ...
...
[GeoProxyScan] Ringkasan: Total dicek: 110 | Berhasil: 95 | Gagal: 15
```

### Opsi Perintah `geo`

Perintah utama CLI saat ini adalah:

```bash
node index.js geo [opsi]
```

Opsi yang tersedia:

- `--ip` (`string`):  
  Alamat IP yang ingin dicek. Jika tidak diisi, `ip-api.com` akan menggunakan IP publik Anda saat ini.

- `--raw` (`boolean`):  
  Jika di-set ke `true`, akan menampilkan respons mentah dari `ip-api.com` dalam format JSON, tanpa formatting tambahan.

### Konfigurasi Proxy & Environment

Pengaturan utama berada di file `.env` (opsional) dan dibaca oleh `src/config.js`. Contoh konfigurasi:

```env
# Aktifkan / nonaktifkan penggunaan proxy untuk ip-api
PROXY_ENABLED=true

# Target penggunaan proxy:
# - ip-api-only  -> hanya untuk request ke ip-api
# - all          -> disiapkan jika ingin dipakai juga di endpoint lain
PROXY_TARGET_MODE=ip-api-only

# Maksimal jumlah proxy yang diuji (0 = semua yang tersedia)
PROXY_MAX_RETRY=0

# Timeout request ke ip-api per proxy (ms)
PROXY_REQUEST_TIMEOUT_MS=7000

# (Opsional) Override sumber daftar proxy per tipe, pisahkan dengan koma
# PROXY_SOCKS5_URLS=https://.../socks5.txt,https://.../socks5-2.txt
# PROXY_HTTP_URLS=...
# PROXY_HTTPS_URLS=...
# PROXY_SOCKS4_URLS=...
```

Secara default, daftar proxy akan diambil dari beberapa sumber publik GitHub dan digabung per tipe (`http`, `https`, `socks4`, `socks5`) sebelum digunakan dalam rotasi.
