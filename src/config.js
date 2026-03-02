"use strict";

const path = require("path");
const dotenv = require("dotenv");

// Load .env if present
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

// Base URL untuk layanan geolokasi ip-api
const IP_API_URL = process.env.IP_API_URL || "http://ip-api.com/json";

// Pengaturan proxy
const PROXY_ENABLED =
  (process.env.PROXY_ENABLED || "true").toLowerCase() === "true";

// Max retry untuk mencoba proxy berbeda.
// Jika tidak di-set, akan menggunakan jumlah proxy yang tersedia.
function clampRetry(value) {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return 0;
  return num;
}

const PROXY_MAX_RETRY = clampRetry(process.env.PROXY_MAX_RETRY);

// Timeout request ke ip-api (ms)
const PROXY_REQUEST_TIMEOUT_MS =
  Number(process.env.PROXY_REQUEST_TIMEOUT_MS) || 7000;

// Mode target proxy: hanya untuk ip-api (default) atau "all"
const PROXY_TARGET_MODE = process.env.PROXY_TARGET_MODE || "ip-api-only";

// Helper untuk membaca daftar URL dari env (dipisah koma)
function readUrlList(envKey, fallback) {
  const raw = process.env[envKey];
  if (!raw) return fallback;
  return raw
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

// Sumber proxy default, dikelompokkan per tipe agar tidak tercampur
const PROXY_SOURCE_URLS = {
  https: readUrlList("PROXY_HTTPS_URLS", [
    // "https://raw.githubusercontent.com/Vann-Dev/proxy-list/refs/heads/main/proxies/https.txt",
    // "https://raw.githubusercontent.com/databay-labs/free-proxy-list/refs/heads/master/https.txt",
    // "https://raw.githubusercontent.com/zloi-user/hideip.me/refs/heads/master/https.txt",
    // "https://raw.githubusercontent.com/ebrasha/abdal-proxy-hub/refs/heads/main/https-proxy-list-by-EbraSha.txt",
  ]),
  http: readUrlList("PROXY_HTTP_URLS", [
    // "https://raw.githubusercontent.com/Vann-Dev/proxy-list/refs/heads/main/proxies/http.txt",
    // "https://raw.githubusercontent.com/databay-labs/free-proxy-list/refs/heads/master/http.txt",
    // "https://raw.githubusercontent.com/variableninja/proxyscraper/refs/heads/main/proxies/http.txt",
    // "https://raw.githubusercontent.com/Skillter/ProxyGather/refs/heads/master/proxies/working-proxies-http.txt",
    // "https://raw.githubusercontent.com/zloi-user/hideip.me/refs/heads/master/http.txt",
    // "https://raw.githubusercontent.com/ClearProxy/checked-proxy-list/refs/heads/main/http/raw/all.txt",
    // "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/http_proxies.txt",
    // "https://raw.githubusercontent.com/ebrasha/abdal-proxy-hub/refs/heads/main/http-proxy-list-by-EbraSha.txt",
  ]),
  socks5: readUrlList("PROXY_SOCKS5_URLS", [
    // "https://raw.githubusercontent.com/ClearProxy/checked-proxy-list/refs/heads/main/socks5/raw/all.txt",
    // "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks5_proxies.txt",
    // "https://raw.githubusercontent.com/Vann-Dev/proxy-list/refs/heads/main/proxies/socks5.txt",
    // "https://raw.githubusercontent.com/databay-labs/free-proxy-list/refs/heads/master/socks5.txt",
    // "https://raw.githubusercontent.com/zloi-user/hideip.me/refs/heads/master/socks5.txt",
    "https://raw.githubusercontent.com/Skillter/ProxyGather/refs/heads/master/proxies/working-proxies-socks5.txt",
    // "https://raw.githubusercontent.com/ebrasha/abdal-proxy-hub/refs/heads/main/socks5-proxy-list-by-EbraSha.txt",
  ]),
  socks4: readUrlList("PROXY_SOCKS4_URLS", [
    // "https://raw.githubusercontent.com/ClearProxy/checked-proxy-list/refs/heads/main/socks4/raw/all.txt",
    // "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks4_proxies.txt",
    // "https://raw.githubusercontent.com/Vann-Dev/proxy-list/refs/heads/main/proxies/socks4.txt",
    // "https://raw.githubusercontent.com/zloi-user/hideip.me/refs/heads/master/socks4.txt",
    // "https://raw.githubusercontent.com/Skillter/ProxyGather/refs/heads/master/proxies/working-proxies-socks4.txt",
    // "https://raw.githubusercontent.com/ebrasha/abdal-proxy-hub/refs/heads/main/socks4-proxy-list-by-EbraSha.txt",
    // "https://raw.githubusercontent.com/variableninja/proxyscraper/refs/heads/main/proxies/socks.txt",
  ]),
};

module.exports = {
  IP_API_URL,
  PROXY_ENABLED,
  PROXY_MAX_RETRY,
  PROXY_REQUEST_TIMEOUT_MS,
  PROXY_TARGET_MODE,
  PROXY_SOURCE_URLS,
};
