import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mode = process.env.VITE_APP_ENV ?? process.env.NODE_ENV ?? "production";
const viteEnv = loadEnv(mode, path.resolve(__dirname, "../.."), "VITE_");
const appEnv = process.env.VITE_APP_ENV ?? viteEnv.VITE_APP_ENV;
const allowIndexing = appEnv === "production";
const robotsPath = path.resolve(__dirname, "../public/robots.txt");

const robotsContent = allowIndexing
    ? "User-agent: *\nAllow: /\n\nSitemap: https://nique.net/sitemap.xml\n"
    : "User-agent: *\nDisallow: /\n";

fs.writeFileSync(robotsPath, robotsContent, "utf8");
console.log(
    `[generate-robots] ${allowIndexing ? "indexable" : "blocked"} policy written to ${robotsPath}`,
);
