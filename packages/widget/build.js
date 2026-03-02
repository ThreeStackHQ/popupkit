#!/usr/bin/env node
import * as esbuild from "esbuild";

const watch = process.argv.includes("--watch");

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: ["src/widget.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "PopupKit",
  outfile: "dist/widget.min.js",
  target: ["es2015"],
  platform: "browser",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log("👀 Watching widget for changes...");
} else {
  const result = await esbuild.build(options);
  const fs = await import("fs");
  const stat = fs.statSync("dist/widget.min.js");
  console.log(
    `✅ widget.min.js built — ${(stat.size / 1024).toFixed(1)}KB`
  );
}
