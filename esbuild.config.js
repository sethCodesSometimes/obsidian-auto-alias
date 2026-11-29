// Bundles the plugin with esbuild. Run `npm run dev` (watch) or `npm run build`.
const esbuild = require("esbuild");
const path = require("path");

const production = process.argv.includes("production");

esbuild
  .build({
    entryPoints: [path.join(__dirname, "src", "main.ts")],
    bundle: true,
    outfile: path.join(__dirname, "main.js"),
    format: "cjs",
    target: "es2020",
    platform: "node",
    external: ["obsidian"],
    sourcemap: production ? false : "inline",
    minify: production,
    logLevel: "info",
  })
  .catch(() => process.exit(1));