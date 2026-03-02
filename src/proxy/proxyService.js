"use strict";

const axios = require("axios");
const { PROXY_SOURCE_URLS, PROXY_MAX_RETRY, PROXY_REQUEST_TIMEOUT_MS } = require("../config");
const { buildAxiosConfigForProxy } = require("./proxyAgents");

/**
 * @typedef {import("./proxyAgents").NormalizedProxy} NormalizedProxy
 */

/** @type {{ http: NormalizedProxy[], https: NormalizedProxy[], socks4: NormalizedProxy[], socks5: NormalizedProxy[] } | null} */
let cachedProxyPools = null;

/**
 * Ambil teks daftar proxy dari sebuah URL.
 *
 * @param {string} url
 * @returns {Promise<string>}
 */
async function fetchProxyListText(url) {
  const resp = await axios.get(url, {
    timeout: 7000,
  });
  if (!resp || typeof resp.data !== "string") {
    throw new Error(`Gagal membaca daftar proxy dari ${url}`);
  }
  return resp.data;
}

/**
 * Parse satu baris proxy menjadi objek NormalizedProxy.
 * Format umum: host:port atau host:port:username:password (kita hanya ambil host & port).
 *
 * @param {string} line
 * @param {"http"|"https"|"socks4"|"socks5"} type
 * @returns {NormalizedProxy | null}
 */
function parseProxyLine(line, type) {
  if (!line) return null;
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;

  const parts = trimmed.split(":");
  if (parts.length < 2) return null;

  const host = parts[0].trim();
  const portNum = Number(parts[1].trim());

  if (!host || !Number.isFinite(portNum) || portNum <= 0) {
    return null;
  }

  return {
    type,
    host,
    port: portNum,
  };
}

/**
 * Konversi teks daftar proxy menjadi array NormalizedProxy unik.
 *
 * @param {string} text
 * @param {"http"|"https"|"socks4"|"socks5"} type
 * @returns {NormalizedProxy[]}
 */
function parseProxyList(text, type) {
  const lines = text.split(/\r?\n/);
  const seen = new Set();
  const result = [];

  for (const line of lines) {
    const proxy = parseProxyLine(line, type);
    if (!proxy) continue;

    const key = `${proxy.type}://${proxy.host}:${proxy.port}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(proxy);
  }

  return result;
}

/**
 * Shuffle array (Fisher–Yates) untuk distribusi proxy merata.
 *
 * @template T
 * @param {T[]} arr
 * @returns {T[]}
 */
function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Mengambil dan menggabungkan seluruh daftar proxy per tipe (http/https/socks4/socks5).
 * Hasilnya disimpan di cache dalam memori agar tidak diambil berulang kali.
 *
 * @returns {Promise<{ http: NormalizedProxy[], https: NormalizedProxy[], socks4: NormalizedProxy[], socks5: NormalizedProxy[] }>}
 */
async function loadProxyPools() {
  if (cachedProxyPools) {
    return cachedProxyPools;
  }

  const result = {
    http: [],
    https: [],
    socks4: [],
    socks5: [],
  };

  // Proses per tipe agar tidak tercampur
  const types = /** @type const */ (["https", "http", "socks5", "socks4"]);

  for (const type of types) {
    const urls = PROXY_SOURCE_URLS[type] || [];
    const collected = [];

    for (const url of urls) {
      try {
        const text = await fetchProxyListText(url);
        const parsed = parseProxyList(text, /** @type any */ (type));
        collected.push(...parsed);
      } catch {
        // Jika satu sumber gagal, lanjut ke sumber berikutnya tanpa menghentikan proses
        // (untuk kestabilan).
      }
    }

    result[type] = shuffleArray(collected);
  }

  cachedProxyPools = result;
  return result;
}

/**
 * Bangun urutan proxy untuk percobaan (max PROXY_MAX_RETRY),
 * diambil secara round-robin dari setiap tipe agar seimbang.
 *
 * @returns {Promise<NormalizedProxy[]>}
 */
async function buildProxyRotationOrder() {
  const pools = await loadProxyPools();
  const order = [];

  const buckets = {
    https: pools.https.slice(),
    http: pools.http.slice(),
    socks5: pools.socks5.slice(),
    socks4: pools.socks4.slice(),
  };

  const typesOrder = /** @type const */ (["https", "http", "socks5", "socks4"]);

  const maxToTake =
    typeof PROXY_MAX_RETRY === "number" && PROXY_MAX_RETRY > 0
      ? PROXY_MAX_RETRY
      : Infinity;

  while (order.length < maxToTake) {
    let addedInRound = false;
    for (const type of typesOrder) {
      const bucket = /** @type NormalizedProxy[] */ (buckets[type]);
      if (bucket.length === 0) {
        continue;
      }
      order.push(bucket.shift());
      addedInRound = true;
      if (order.length >= maxToTake) break;
    }
    if (!addedInRound) break;
  }

  return order;
}

/**
 * Lakukan request GET ke targetUrl menggunakan rotasi proxy.
 * Otomatis blacklist proxy yang gagal (hanya untuk sesi proses ini).
 *
 * @param {string} targetUrl
 * @param {{
 *   concurrency?: number,
 *   totalAll?: number,
 *   onAttempt?: (info: { index: number, total: number, proxy: NormalizedProxy }) => void,
 *   onResult?: (info: { index: number, total: number, proxy: NormalizedProxy, success: boolean, error?: any, data?: any }) => void
 * }} [options]
 * @returns {Promise<import("axios").AxiosResponse<any>>}
 */
async function getWithProxyRotation(targetUrl, options) {
  const proxies = await buildProxyRotationOrder();
  const failedKeys = new Set();

  let lastError = null;
  /** @type {import("axios").AxiosResponse<any> | null} */
  let firstSuccess = null;

  const total =
    options && typeof options.totalAll === "number"
      ? options.totalAll
      : proxies.length;

  let currentIndex = 0;
  const desiredConcurrency =
    options && typeof options.concurrency === "number" && options.concurrency > 0
      ? options.concurrency
      : 5;
  const actualConcurrency = Math.min(desiredConcurrency, proxies.length);

  async function worker() {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const i = currentIndex;
      if (i >= proxies.length) {
        break;
      }
      currentIndex += 1;

      const proxy = proxies[i];
      const key = `${proxy.type}://${proxy.host}:${proxy.port}`;
      if (failedKeys.has(key)) {
        continue;
      }

      try {
        if (options && typeof options.onAttempt === "function") {
          options.onAttempt({
            index: i + 1,
            total,
            proxy,
          });
        }

        const axiosConfig = buildAxiosConfigForProxy(proxy, targetUrl, {
          timeout: PROXY_REQUEST_TIMEOUT_MS,
        });

        const response = await axios.get(targetUrl, axiosConfig);

        if (options && typeof options.onResult === "function") {
          options.onResult({
            index: i + 1,
            total,
            proxy,
            success: true,
            data: response && response.data,
          });
        }

        if (!firstSuccess) {
          firstSuccess = response;
        }
      } catch (err) {
        failedKeys.add(key);
        lastError = err;

        if (options && typeof options.onResult === "function") {
          options.onResult({
            index: i + 1,
            total,
            proxy,
            success: false,
            error: err,
          });
        }
        // Coba proxy berikutnya
      }
    }
  }

  const workers = [];
  for (let w = 0; w < actualConcurrency; w += 1) {
    workers.push(worker());
  }

  await Promise.all(workers);

  if (firstSuccess) {
    return firstSuccess;
  }

  if (lastError) {
    throw new Error(
      "Gagal mengakses layanan geolokasi melalui semua proxy yang dicoba. " +
        "Kemungkinan semua proxy sedang tidak responsif atau koneksi jaringan bermasalah."
    );
  }

  throw new Error("Tidak ada proxy yang tersedia untuk digunakan.");
}

module.exports = {
  loadProxyPools,
  buildProxyRotationOrder,
  getWithProxyRotation,
};

