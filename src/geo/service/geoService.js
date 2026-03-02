"use strict";

const axios = require("axios");
const {
  IP_API_URL,
  PROXY_ENABLED,
  PROXY_TARGET_MODE,
  PROXY_REQUEST_TIMEOUT_MS,
} = require("../../config");
const {
  loadProxyPools,
  getWithProxyRotation,
} = require("../../proxy/proxyService");
const { createLocationFromIpApi } = require("../model/locationModel");

/**
 * Build the full URL for ip-api request based on the given IP.
 * When ip is falsy, ip-api will use the caller IP.
 *
 * @param {string | undefined} ip
 * @returns {string}
 */
function buildIpApiUrl(ip) {
  if (ip && typeof ip === "string" && ip.trim().length > 0) {
    return `${IP_API_URL}/${encodeURIComponent(ip.trim())}`;
  }
  return IP_API_URL;
}

/**
 * Fetch geolocation information from ip-api.com.
 *
 * @param {string | undefined} ip
 * @returns {Promise<object>}
 */
async function fetchGeoLocation(ip) {
  const url = buildIpApiUrl(ip);

  let response;

  // Gunakan proxy untuk ip-api jika diaktifkan
  const shouldUseProxy =
    PROXY_ENABLED &&
    (PROXY_TARGET_MODE === "ip-api-only" || PROXY_TARGET_MODE === "all");

  if (shouldUseProxy) {
    const BRAND = "GeoProxyScan";

    const pools = await loadProxyPools();
    const totalAll =
      pools.https.length +
      pools.http.length +
      pools.socks5.length +
      pools.socks4.length;

    console.log(
      `[${BRAND}] [STATS] HTTPS: ${pools.https.length} | HTTP: ${pools.http.length} | SOCKS5: ${pools.socks5.length} | SOCKS4: ${pools.socks4.length}`
    );

    let attempts = 0;
    let successCount = 0;
    let failCount = 0;

    response = await getWithProxyRotation(url, {
      totalAll,
      onAttempt: ({ index, total, proxy }) => {
        console.log(
          `[${index} / ${total}] - [${proxy.type.toUpperCase()}] ${proxy.host}:${
            proxy.port
          }`
        );
      },
      onResult: ({ index, total, proxy, success, data }) => {
        attempts += 1;

        const prefix = `[${index} / ${total}] - [${proxy.type.toUpperCase()}]`;

        if (!success) {
          failCount += 1;
          console.log(`${prefix} [FAILED] ${proxy.host}:${proxy.port}`);
          return;
        }

        successCount += 1;
        console.log(`${prefix} [SUCCESS] ${proxy.host}:${proxy.port}`);

        if (!data) {
          return;
        }

        try {
          const loc = createLocationFromIpApi(data);
          const city = loc.city || "-";
          const regionName = loc.regionName || "-";
          const region = loc.region || "-";
          const country = loc.country || "-";
          const countryCode = loc.countryCode || "-";
          const isp = loc.isp || "-";
          const org = loc.org || "-";
          const asn = loc.as || "-";

          console.log(
            `${prefix} [INFO] IP: ${loc.query} | LOKASI: ${city}, ${regionName} [${region}], ${country} (${countryCode}) | ISP: ${isp} | Organisasi: ${org} | AS: ${asn}`
          );
        } catch {
          // Jika parsing gagal, cukup tampilkan sukses tanpa detail tambahan
        }
      },
    });

    console.log(
      `[${BRAND}] Ringkasan: Total dicek: ${attempts} | Berhasil: ${successCount} | Gagal: ${failCount}`
    );
  } else {
    response = await axios.get(url, {
      timeout: PROXY_REQUEST_TIMEOUT_MS,
    });
  }

  if (!response || !response.data) {
    throw new Error("Respons dari layanan geolokasi kosong.");
  }

  return response.data;
}

module.exports = {
  buildIpApiUrl,
  fetchGeoLocation,
};
