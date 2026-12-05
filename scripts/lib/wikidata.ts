import { fetchRetry } from "./http";

export interface WikidataInfo {
  qid: string;
  en?: string;
  he?: string;
  ar?: string;
  description?: string;
  image?: string;
  pleiades?: string;
  wikipedia?: string;
  inception?: number; // year
}

const ENDPOINT = "https://query.wikidata.org/sparql";
const BATCH = 100;

function query(ids: string[]) {
  return `SELECT ?item ?en ?he ?ar ?desc ?image ?pleiades ?wp ?inception WHERE {
  VALUES ?item { ${ids.map((q) => `wd:${q}`).join(" ")} }
  OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
  OPTIONAL { ?item rdfs:label ?he FILTER(LANG(?he) = "he") }
  OPTIONAL { ?item rdfs:label ?ar FILTER(LANG(?ar) = "ar") }
  OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?item wdt:P18 ?image }
  OPTIONAL { ?item wdt:P1584 ?pleiades }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?wp schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}`;
}

type Binding = Record<string, { value: string } | undefined>;

export async function fetchWikidata(qids: string[]): Promise<Map<string, WikidataInfo>> {
  const out = new Map<string, WikidataInfo>();
  const unique = [...new Set(qids)];
  for (let i = 0; i < unique.length; i += BATCH) {
    const batch = unique.slice(i, i + BATCH);
    console.log(`Wikidata: ${Math.min(i + BATCH, unique.length)}/${unique.length}`);
    try {
      const res = await fetchRetry(ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ query: query(batch) }),
      });
      const json = (await res.json()) as { results: { bindings: Binding[] } };
      for (const b of json.results.bindings) {
        const qid = b.item!.value.split("/").pop()!;
        const cur = out.get(qid) ?? { qid };
        // Several rows per item (multiple images etc.): keep the first value seen for each field.
        cur.en ??= b.en?.value;
        cur.he ??= b.he?.value;
        cur.ar ??= b.ar?.value;
        cur.description ??= b.desc?.value;
        cur.image ??= b.image?.value.replace(/^http:/, "https:");
        cur.pleiades ??= b.pleiades?.value;
        cur.wikipedia ??= b.wp?.value;
        if (cur.inception === undefined && b.inception) {
          const m = /^(-?)0*(\d+)-/.exec(b.inception.value.replace(/^\+/, ""));
          if (m) cur.inception = (m[1] ? -1 : 1) * Number(m[2]);
        }
        out.set(qid, cur);
      }
    } catch (e) {
      console.warn(`  Wikidata batch failed, continuing without it: ${(e as Error).message}`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return out;
}

/** Commons file URL → a width-limited thumbnail URL. */
export function thumb(url: string, width = 640) {
  return url ? `${url}${url.includes("?") ? "&" : "?"}width=${width}` : "";
}
