// Separate chunk for views beyond the detailed central extract.
import forest from "./region-forest.json";
import parks from "./region-parks.json";
import water from "./region-water.json";
import roads from "./region-roads.json";
import streets from "./region-streets.json";
import places from "./region-places.json";

export const geography = {
  green: forest.green + ";" + parks.green,
  urban: places.urban,
  water: water.water,
  roads: [
    streets.road0,
    roads.minor + ";" + streets.minor,
    streets.road2,
    places.road3,
    streets.road4,
    roads.road5,
  ],
  districts: places.districts as [number, number, number, string][],
  streets: places.streets as [number, number, number, number, number, string][],
};
