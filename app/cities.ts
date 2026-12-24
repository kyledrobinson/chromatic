import type { Point } from "./light";

export type Place = {name:string; zone?:string} & Point;

// Approximate direction of each illustrated view, clockwise from north.
// Coordinates match the 0.1° weather grid. Nearby matches never replace the
// visitor's own coordinates or infer a location from a time zone.
export const cities = [
  {name:"Toronto",   lat:43.7,lon:-79.4, zone:"America/Toronto",   view:"Lake Ontario",       bearing:  4, radius:22},
  {name:"Vancouver", lat:49.3,lon:-123.1,zone:"America/Vancouver", view:"False Creek",        bearing: 12, radius:15},
  {name:"Montréal",  lat:45.5,lon:-73.6, zone:"America/Toronto",   view:"Old Port",           bearing:310, radius:18},
  {name:"London",    lat:51.5,lon:-.1,   zone:"Europe/London",     view:"Westminster",        bearing:265, radius:22},
  {name:"Lagos",     lat: 6.5,lon:3.4,   zone:"Africa/Lagos",      view:"Lekki–Ikoyi Bridge", bearing:315, radius:21},
  {name:"Tokyo",     lat:35.7,lon:139.8, zone:"Asia/Tokyo",        view:"Sumida River",       bearing: 90, radius:25},
  {name:"Mumbai",    lat:19.1,lon:72.8,  zone:"Asia/Kolkata",      view:"Bandra Fort",        bearing:165, radius:18},
  {name:"Sydney",    lat:-33.9,lon:151.2,zone:"Australia/Sydney",   view:"Mrs Macquaries Point",bearing:307, radius:22}
] as const;
export type City = typeof cities[number];

export function nearbyCity(point?:Point) {
  if (!point) return;
  return cities.find(city=>{
    const north=(point.lat-city.lat)*111;
    const east=(point.lon-city.lon)*111*Math.cos(city.lat*Math.PI/180);
    return Math.hypot(north,east)<=city.radius;
  });
}
