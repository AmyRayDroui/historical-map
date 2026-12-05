import { gunzipSync } from "node:zlib";
import { parse } from "csv-parse/sync";
import { config } from "../config";
import { cached, fetchRetry } from "./http";

export interface PleiadesPlace {
  id: string;
  minDate?: number;
  maxDate?: number;
}

/** Pleiades places dump → id → attested date range. Failure is non-fatal. */
export async function fetchPleiades(): Promise<Map<string, PleiadesPlace>> {
  const out = new Map<string, PleiadesPlace>();
  try {
    const gz = await cached(".cache/pleiades-places.csv.gz", config.refresh, async () => Buffer.from(await (await fetchRetry(config.pleiadesUrl)).arrayBuffer()));
    const rows = parse(gunzipSync(gz), { columns: true, skip_empty_lines: true, relax_quotes: true, relax_column_count: true }) as Record<string, string>[];
    for (const r of rows) {
      const min = r.minDate === "" || r.minDate === undefined ? undefined : Number(r.minDate);
      const max = r.maxDate === "" || r.maxDate === undefined ? undefined : Number(r.maxDate);
      out.set(String(r.id), { id: String(r.id), minDate: Number.isFinite(min) ? min : undefined, maxDate: Number.isFinite(max) ? max : undefined });
    }
    console.log(`Pleiades: ${out.size} places`);
  } catch (e) {
    console.warn(`Pleiades unavailable, continuing without it: ${(e as Error).message}`);
  }
  return out;
}
