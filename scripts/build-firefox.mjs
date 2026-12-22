/**
 * Zero-dependency Firefox Manifest V3 builder for ClickGravity.
 * Copies extension/ into dist/firefox/ and adapts manifest.json for Firefox Gecko (MV3).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "extension");
const OUT = path.join(ROOT, "dist", "firefox");

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(SRC, OUT, { recursive: true });

const manifestPath = path.join(OUT, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

const ffManifest = {
  manifest_version: 3,
  name: manifest.name,
  short_name: manifest.short_name,
  version: manifest.version,
  description: manifest.description,
  icons: manifest.icons,
  action: manifest.action,
  sidebar_action: {
    default_title: manifest.name || "ClickGravity",
    default_panel: "sidepanel/sidepanel.html",
    default_icon: manifest.icons,
  },
  background: {
    scripts: ["background/service-worker.js"],
    type: "module",
  },
  permissions: (manifest.permissions || []).filter((p) => p !== "sidePanel" && p !== "tabGroups"),
  host_permissions: manifest.host_permissions || ["http://*/*", "https://*/*"],
  content_security_policy: manifest.content_security_policy,
  browser_specific_settings: {
    gecko: {
      id: "clickgravity@xbelkin.github.io",
      strict_min_version: "121.0",
    },
  },
};

fs.writeFileSync(manifestPath, `${JSON.stringify(ffManifest, null, 2)}\n`, "utf8");
console.log(`Built Firefox MV3 extension v${ffManifest.version} -> ${OUT}`);
console.log(`Manifest: ${manifestPath}`);
