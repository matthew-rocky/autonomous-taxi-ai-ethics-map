# Central Ottawa street map

The files in this directory contain a simplified extract of [OpenStreetMap contributor data](https://www.openstreetmap.org/copyright) via [OpenFreeMap](https://openfreemap.org/) and the [OpenMapTiles schema](https://openmaptiles.org/). The data is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The extract uses the OpenFreeMap planet snapshot `20261214_190122_pt`, with roads and land cover from zoom 12 and additional downtown detail from zoom 14. Its origin is the northwest corner of Web Mercator tile 4744/5864 at zoom 14. Coordinates increase east and south at 2,048 units per tile. The extract spans six tiles along each axis.

- `terrain.json` contains water, vegetation, urban areas and building outlines.
- `streets.json` contains minor, tertiary and secondary roads.
- `detail.json` contains paths, major roads and label anchors.

Each geometry field stores signed delta pairs encoded in the polyline format, separated by a semicolon between paths. Street records contain road rank, x, y, rotation in degrees, segment length in half units and name. Districts contain x, y and name. The Leaflet renderer decodes and styles these features locally. It uses online OpenStreetMap tiles by default for views beyond regional coverage and close street detail.

## Ottawa–Gatineau regional extension

The `region-*.json` files extend this same ODbL extract with land, waterways, roads and place names at zoom levels 10 through 12. They cover the rectangle between zoom-14 tile corners (4704, 5840) and (4800, 5888). The six-by-six downtown area is cut out so it can be filled by the detailed central map. Street density decreases toward the rural edge.

The extension uses the same origin and path encoding. Each decoded geometry coordinate represents eight central map units. Label anchors use central units directly. Regional districts include a place rank before the coordinates, and regional street segments use full central units for length. The app loads the regional data as a separate chunk on demand or when the browser is idle after the first render.
