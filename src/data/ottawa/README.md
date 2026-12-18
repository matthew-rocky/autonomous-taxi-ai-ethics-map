# Central Ottawa street map

The files in this directory contain a simplified extract of [OpenStreetMap contributor data](https://www.openstreetmap.org/copyright) via [OpenFreeMap](https://openfreemap.org/) and the [OpenMapTiles schema](https://openmaptiles.org/). The data is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The extract uses the OpenFreeMap planet snapshot `20261214_190122_pt`, with roads and land cover from zoom 12 and additional downtown detail from zoom 14. Its origin is the northwest corner of Web Mercator tile 4744/5864 at zoom 14. Coordinates increase east and south at 2,048 units per tile. The extract spans six tiles along each axis.

- `terrain.json` contains water, vegetation, urban areas and building outlines.
- `streets.json` contains minor, tertiary and secondary roads.
- `detail.json` contains paths, major roads and label anchors.

Each geometry field stores signed delta pairs encoded in the polyline format, separated by a semicolon between paths. Street records contain road rank, x, y, rotation in degrees, segment length in half units and name. Districts contain x, y and name. The Leaflet renderer decodes and styles these features locally. It uses online CARTO map tiles for wider views and close street detail.
