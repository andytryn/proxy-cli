"use strict";

const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");
const { handleGeoLookupCommand } = require("./geo/controller/locationController");

async function runCli() {
  const argv = yargs(hideBin(process.argv))
    .scriptName("inaproc-cli")
    .usage("Penggunaan: $0 <perintah> [opsi]")
    .command(
      "geo",
      "Cek informasi geolokasi berdasarkan alamat IP menggunakan layanan ip-api.com",
      (y) =>
        y
          .option("ip", {
            type: "string",
            describe:
              "Alamat IP yang ingin dicek. Jika tidak diisi, akan menggunakan IP publik Anda saat ini.",
          })
          .option("raw", {
            type: "boolean",
            default: false,
            describe:
              "Tampilkan response mentah dalam format JSON tanpa formatting tambahan.",
          }),
      async (args) => {
        await handleGeoLookupCommand(args);
      }
    )
    .demandCommand(1, "Harap pilih salah satu perintah yang tersedia.")
    .strict()
    .help()
    .locale("id")
    .wrap(Math.min(100, yargs.terminalWidth ? yargs.terminalWidth() : 100))
    .parseAsync();

  return argv;
}

module.exports = {
  runCli,
};
