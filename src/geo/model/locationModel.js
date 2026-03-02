"use strict";

/**
 * Normalize raw ip-api response into a clean Location model.
 *
 * @param {object} raw
 * @returns {{ status: string, country: string, countryCode: string, region: string, regionName: string, city: string, zip: string, lat: number, lon: number, timezone: string, isp: string, org: string, as: string, query: string }}
 */
function createLocationFromIpApi(raw) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Data geolokasi tidak valid atau kosong.");
  }

  return {
    status: raw.status || "",
    country: raw.country || "",
    countryCode: raw.countryCode || "",
    region: raw.region || "",
    regionName: raw.regionName || "",
    city: raw.city || "",
    zip: raw.zip || "",
    lat: typeof raw.lat === "number" ? raw.lat : Number(raw.lat) || 0,
    lon: typeof raw.lon === "number" ? raw.lon : Number(raw.lon) || 0,
    timezone: raw.timezone || "",
    isp: raw.isp || "",
    org: raw.org || "",
    as: raw.as || "",
    query: raw.query || "",
  };
}

module.exports = {
  createLocationFromIpApi,
};
