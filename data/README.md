# data/

- `region.geojson`: study-region clip polygons. **The shipped file is a generous hand-drawn approximation, not a border.** Keep the `role` property: `main`, `golan` (the latter only with `--golan`).
- `overrides.json`: manual per-site fixes, keyed by OSM id (`way/123`, `relation/456`, `node/789`):

```json
{
  "way/123": { "name_en": "Tel Example", "eras": ["canaanite", "israelite"], "start": -1500, "end": -586, "exclude": false }
}
```
`eras` replaces the computed eras; `add_eras` adds to them; `exclude: true` drops the site.
