import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const UA = "antiquities-map/0.1 (open-source hobby project; contact: set-your-email@example.com)";

/** Read a cached file or produce it. Caches live in .cache/ so reruns are fast and polite to the APIs. */
export async function cached(path: string, refresh: boolean, produce: () => Promise<Buffer | string>): Promise<Buffer> {
  if (!refresh && existsSync(path)) return readFileSync(path);
  const data = await produce();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
  return Buffer.from(data);
}

export async function fetchRetry(url: string, init: RequestInit = {}, tries = 3): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { ...init, headers: { "User-Agent": UA, ...(init.headers ?? {}) } });
      if (res.ok) return res;
      last = new Error(`${res.status} ${res.statusText} for ${url}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (e) {
      last = e;
    }
    await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
  }
  throw last;
}
