/**
 * Web mercator projection (EPSG:3857) with 256 pixel tiles. The order of the operations is the one of leaflet, so that
 * dragging a marker results in exactly the same coordinates.
 */
export type LatLng = {lat: number, lng: number};
export type Point = {x: number, y: number};

export const TILE_SIZE = 256;

const EARTH_RADIUS = 6378137;
const MAX_LATITUDE = 85.0511287798;
const RADIANT = Math.PI / 180;
const DEGREE = 180 / Math.PI;
const FACTOR = 0.5 / (Math.PI * EARTH_RADIUS);

export const point = (x: number, y: number): Point => ({x, y});
export const add = (a: Point, b: Point) => point(a.x + b.x, a.y + b.y);
export const subtract = (a: Point, b: Point) => point(a.x - b.x, a.y - b.y);
export const multiply = (a: Point, factor: number) => point(a.x * factor, a.y * factor);
export const apply = (a: Point, fn: (value: number) => number) => point(fn(a.x), fn(a.y));
export const round = (a: Point) => apply(a, Math.round);
export const length = (a: Point) => Math.sqrt(a.x * a.x + a.y * a.y);
/** if a point is within a container of the given size around the origin */
export const fits = (a: Point, size: Point) => Math.abs(a.x) <= size.x && Math.abs(a.y) <= size.y;

export const worldSize = (zoom: number) => TILE_SIZE * Math.pow(2, zoom);
export const zoomScale = (toZoom: number, fromZoom: number) => worldSize(toZoom) / worldSize(fromZoom);
export const scaleZoom = (scale: number, fromZoom: number) => (
    Math.log(scale * worldSize(fromZoom) / TILE_SIZE) / Math.LN2
);

export const project = ({lat, lng}: LatLng, zoom: number): Point => {
    const sin = Math.sin(Math.max(Math.min(MAX_LATITUDE, lat), -MAX_LATITUDE) * RADIANT);
    const size = worldSize(zoom);

    return point(
        size * (FACTOR * (EARTH_RADIUS * lng * RADIANT) + 0.5),
        size * (-FACTOR * (EARTH_RADIUS * Math.log((1 + sin) / (1 - sin)) / 2) + 0.5)
    );
};

export const unproject = ({x, y}: Point, zoom: number): LatLng => {
    const size = worldSize(zoom);

    return {
        lat: (2 * Math.atan(Math.exp((y / size - 0.5) / -FACTOR / EARTH_RADIUS)) - (Math.PI / 2)) * DEGREE,
        lng: (x / size - 0.5) / FACTOR * DEGREE / EARTH_RADIUS,
    };
};
