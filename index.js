"use strict";

const { runCli } = require("./src/cli");

async function main() {
  try {
    await runCli();
  } catch (err) {
    // Top-level error handler in Bahasa Indonesia as per project guidelines
    const message =
      (err && err.message) || "Terjadi kesalahan yang tidak diketahui.";

    console.error("Terjadi kesalahan:", message);

    if (err && err.response && err.response.data) {
      console.error("Detail dari server:", err.response.data);
    }

    process.exitCode = 1;
  }
}

main();

module.exports = {
  main,
};
