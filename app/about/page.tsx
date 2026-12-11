import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import type { DataMeta } from "@/lib/types";

export const metadata: Metadata = {
  title: "About · Antiquities Map",
  description:
    "How to read the Antiquities Map, and where its data comes from.",
};

// Read at build time: the site is a static export.
async function readMeta(): Promise<DataMeta | null> {
  try {
    return JSON.parse(
      await readFile(path.join(process.cwd(), "public/data/meta.json"), "utf8"),
    ) as DataMeta;
  } catch {
    return null;
  }
}

export default async function About() {
  const meta = await readMeta();
  return (
    <main className="about">
      <article className="plate about-plate">
        <Link href="/" className="about-back">
          ← Back to the map
        </Link>

        <h1>About this map</h1>
        <p className="about-lede">
          Archaeological sites of the land, era by era.
        </p>
        <h2>Reading the map</h2>
        <p>
          Realm borders are approximate: a dashed line marks a border known
          roughly, a dotted one a realm whose area is known but not its edges.
          Place names are those in use in the year shown.
        </p>

        <h2>Sources</h2>
        <ul>
          <li>
            Realm borders and place names from{" "}
            <a href="https://levantthroughtime.com">
              Southern Levant Through Time
            </a>{" "}
            (CC BY 4.0).
          </li>
          <li>
            Map data ©{" "}
            <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>{" "}
            contributors (ODbL), tiles by{" "}
            <a href="https://openfreemap.org">OpenFreeMap</a>.
          </li>
          <li>
            Periods from <a href="https://pleiades.stoa.org">Pleiades</a> (CC
            BY).
          </li>
          <li>
            Names, images and text from{" "}
            <a href="https://www.wikidata.org">Wikidata</a> (CC0) and Wikipedia
            (CC BY-SA).
          </li>
        </ul>
      </article>
    </main>
  );
}
