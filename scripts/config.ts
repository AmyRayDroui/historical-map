/** Product decisions that are config flags, not code (PLAN §2). Set via env vars or CLI flags. */
const argv = process.argv.slice(2);
const flag = (name: string, env: string, def = false) => {
  if (argv.includes(`--${name}`)) return true;
  if (argv.includes(`--no-${name}`)) return false;
  const v = process.env[env];
  return v === undefined ? def : ["1", "true", "yes"].includes(v.toLowerCase());
};

export const config = {
  /** The Golan Heights are part of the study region; `--no-golan` leaves them out. */
  includeGolan: flag("golan", "INCLUDE_GOLAN", true),
  refresh: argv.includes("--refresh"),
  pleiadesUrl: process.env.PLEIADES_URL ?? "https://atlantides.org/downloads/pleiades/dumps/pleiades-places-latest.csv.gz",
  overpassEndpoints: (process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter").split(","),
};
