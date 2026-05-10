import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const src = path.join(root, "node_modules", "openchemlib", "dist", "resources.json");
const dest = path.join(root, "public", "openchemlib-resources.json");

if (!fs.existsSync(src)) {
  console.warn("openchemlib: resources.json not found (run npm install)");
  process.exit(0);
}
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
