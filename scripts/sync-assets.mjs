#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const defaultSource = path.resolve(repoRoot, "..", "squirrel-assets", "generated");
const sourceDir = process.env.SQUIRREL_ASSETS_SRC
  ? path.resolve(process.env.SQUIRREL_ASSETS_SRC)
  : defaultSource;

const targetDir = path.resolve(repoRoot, "packages", "squirrel-assets", "generated");
const registryPath = path.resolve(repoRoot, "packages", "squirrel-assets", "registry.json");

if (!fs.existsSync(sourceDir)) {
  console.error(`Source asset directory not found: ${sourceDir}`);
  console.error("Set SQUIRREL_ASSETS_SRC to override the source path.");
  process.exit(1);
}

const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });

let totalCopied = 0;
let verificationFailures = 0;

for (const anim of registry.animations) {
  for (const dir of anim.directions) {
    const dirPath = path.join(targetDir, anim.id, dir);
    if (!fs.existsSync(dirPath)) {
      console.error(`Missing directory: ${dirPath}`);
      verificationFailures++;
      continue;
    }
    const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".png"));
    if (files.length !== anim.frameCount) {
      console.error(
        `Frame count mismatch for ${anim.id}/${dir}: expected ${anim.frameCount}, found ${files.length}`
      );
      verificationFailures++;
    }
    totalCopied += files.length;
  }
}

const acornPath = path.join(targetDir, "objects", "acorn.png");
if (fs.existsSync(acornPath)) {
  totalCopied += 1;
} else {
  console.warn("Warning: objects/acorn.png not found in synced assets.");
}

if (verificationFailures > 0) {
  console.error(`Asset sync completed with ${verificationFailures} verification error(s).`);
  process.exit(1);
}

console.log(`Synced ${totalCopied} validated PNG assets from ${sourceDir} -> ${targetDir}`);
