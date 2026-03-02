"use strict";

const { fetchGeoLocation } = require("../service/geoService");
const { createLocationFromIpApi } = require("../model/locationModel");
const { renderLocationPretty, renderLocationRaw } = require("../view/locationView");
const { PROXY_ENABLED, PROXY_TARGET_MODE } = require("../../config");

/**
 * Controller untuk menangani perintah CLI `geo`.
 *
 * @param {{ ip?: string, raw?: boolean }} args
 * @returns {Promise<void>}
 */
async function handleGeoLookupCommand(args) {
  const ip = args.ip;
  const showRaw = Boolean(args.raw);

  if (ip) {
    console.log(`Mengambil data geolokasi untuk IP: ${ip}`);
  } else {
    console.log("Mengambil data geolokasi untuk IP publik Anda saat ini...");
  }

  try {
    const rawData = await fetchGeoLocation(ip);

    if (showRaw) {
      renderLocationRaw(rawData);
      return;
    }

    // Jika proxy aktif untuk ip-api, hasil detail sudah tercetak per proxy (INFO),
    // sehingga tidak perlu menampilkan ringkasan akhir lagi agar tidak duplikatif.
    const usingProxyForIpApi =
      PROXY_ENABLED &&
      (PROXY_TARGET_MODE === "ip-api-only" || PROXY_TARGET_MODE === "all");

    if (!usingProxyForIpApi) {
      const location = createLocationFromIpApi(rawData);
      renderLocationPretty(location);
    }
  } catch (err) {
    const message =
      (err && err.message) ||
      "Gagal mengambil data geolokasi. Silakan coba lagi beberapa saat lagi.";

    console.error("Terjadi kesalahan saat mengambil data geolokasi:", message);
    throw err;
  }
}

module.exports = {
  handleGeoLookupCommand,
};
