import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const standaloneDirectory = resolve(projectRoot, ".next", "standalone");
const standaloneServer = resolve(standaloneDirectory, "server.js");

if (!existsSync(standaloneServer)) {
  console.log("Standalone output not found; skipping asset copy.");
  process.exit(0);
}

for (const directory of ["static", "public"]) {
  const source = resolve(projectRoot, directory === "static" ? ".next/static" : "public");
  const destination = resolve(standaloneDirectory, directory === "static" ? ".next/static" : "public");

  if (!existsSync(source)) {
    if (directory === "static") {
      throw new Error(`Required Next.js static assets were not found: ${source}`);
    }

    continue;
  }

  mkdirSync(dirname(destination), { recursive: true });
  cpSync(source, destination, { recursive: true, force: true });
}

console.log("Copied static and public assets into standalone output.");
