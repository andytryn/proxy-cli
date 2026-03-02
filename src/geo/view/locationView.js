"use strict";

/**
 * Render location information in a user-friendly Indonesian format.
 *
 * @param {object} location
 * @returns {void}
 */
function renderLocationPretty(location) {
  if (!location) {
    console.log("Tidak ada data geolokasi yang dapat ditampilkan.");
    return;
  }

  console.log("Hasil geolokasi IP:");
  console.log("--------------------");
  console.log(`IP           : ${location.query || "-"}`);
  console.log(`Status       : ${location.status || "-"}`);
  console.log(`Negara       : ${location.country || "-"} (${location.countryCode || "-"})`);
  console.log(`Wilayah      : ${location.regionName || "-"} [${location.region || "-"}]`);
  console.log(`Kota         : ${location.city || "-"}`);
  console.log(`Kode Pos     : ${location.zip || "-"}`);
  console.log(`Koordinat    : ${location.lat}, ${location.lon}`);
  console.log(`Zona Waktu   : ${location.timezone || "-"}`);
  console.log(`ISP          : ${location.isp || "-"}`);
  console.log(`Organisasi   : ${location.org || "-"}`);
  console.log(`AS           : ${location.as || "-"}`);
}

/**
 * Render raw JSON from ip-api in a compact form.
 *
 * @param {object} raw
 * @returns {void}
 */
function renderLocationRaw(raw) {
  console.log(JSON.stringify(raw, null, 2));
}

module.exports = {
  renderLocationPretty,
  renderLocationRaw,
};
