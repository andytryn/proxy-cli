"use strict";

const { HttpsProxyAgent } = require("https-proxy-agent");
const { SocksProxyAgent } = require("socks-proxy-agent");

/**
 * @typedef {Object} NormalizedProxy
 * @property {"http"|"https"|"socks4"|"socks5"} type
 * @property {string} host
 * @property {number} port
 */

/**
 * Build axios request config with appropriate Agent for given proxy and target URL.
 *
 * Selalu set `proxy: false` agar axios tidak menggunakan mekanisme proxy bawaannya,
 * dan hanya memakai agent yang sudah kita atur.
 *
 * @param {NormalizedProxy} proxy
 * @param {string} targetUrl
 * @param {object} [baseConfig]
 * @returns {object}
 */
function buildAxiosConfigForProxy(proxy, targetUrl, baseConfig) {
  const config = Object.assign({}, baseConfig || {});
  const isHttpsTarget = /^https:/i.test(targetUrl);

  const type = proxy.type;
  const host = proxy.host;
  const port = proxy.port;

  if (!host || !port) {
    throw new Error("Proxy tidak valid: host atau port kosong.");
  }

  if (type === "http" || type === "https") {
    const scheme = type;
    const proxyUrl = `${scheme}://${host}:${port}`;
    const agent = new HttpsProxyAgent(proxyUrl);

    if (isHttpsTarget) {
      config.httpsAgent = agent;
    } else {
      config.httpAgent = agent;
    }
  } else if (type === "socks4" || type === "socks5") {
    const scheme = type;
    const proxyUrl = `${scheme}://${host}:${port}`;
    const agent = new SocksProxyAgent(proxyUrl);

    if (isHttpsTarget) {
      config.httpsAgent = agent;
    } else {
      config.httpAgent = agent;
    }
  } else {
    throw new Error(`Tipe proxy tidak dikenal: ${type}`);
  }

  // Pastikan axios tidak memakai opsi proxy bawaan
  config.proxy = false;

  return config;
}

module.exports = {
  buildAxiosConfigForProxy,
};

