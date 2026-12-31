import {
    TILE_SIZE, add, apply, length, multiply, point, project, round, subtract, unproject, zoomScale,
} from './geometry';
import {MAX_ZOOM, MIN_ZOOM, createElement, isRetina, setTransform} from './SlippyMap';
import type {LatLng, Point} from './geometry';
import type SlippyMap from './SlippyMap';
import type {MapEvent} from './SlippyMap';

type Tile = {
    /** completely faded in */
    active?: boolean,
    /** in or near to the visible area of the current zoom level */
    current: boolean,
    element: HTMLImageElement,
    loaded?: number,
    retain?: boolean,
    x: number,
    y: number,
    z: number,
};
type Level = {element: HTMLElement, origin: Point};

const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const FADE_DURATION = 200;
const KEEP_BUFFER = 2;
const PRUNE_DELAY = 250;
const SUBDOMAINS = 'abc';
const UPDATE_INTERVAL = 200;

const getKey = (x: number, y: number, z: number) => x + ':' + y + ':' + z;
const isMobile = () => 'orientation' in window || /mobile/i.test(navigator.userAgent);

/** The tiles of a map: one element per zoom level, the tiles of other levels stay until the new ones are loaded. */
export default class TileGrid {
    map: SlippyMap;
    url: string;
    container: HTMLElement;
    disposers: Array<() => void>;
    levels: Map<number, Level> = new Map();
    tiles: Map<string, Tile> = new Map();
    /** undefined while the map is pinched beyond the zoom limits */
    zoom: number | undefined;
    /** the tiles of other levels are still needed for an animation */
    keepTiles: boolean = false;
    fadeFrame: number;
    pruneTimer: ReturnType<typeof setTimeout>;
    updateTimer: ReturnType<typeof setTimeout> | undefined;
    updateQueued: boolean = false;

    constructor(map: SlippyMap, url: string) {
        this.map = map;
        this.url = url;
        this.container = createElement('div', 'leaflet-layer', map.panes.tile);
        this.container.style.zIndex = '1';

        this.disposers = [
            map.on('viewprereset', this.clear),
            map.on('viewreset', this.handleZoom),
            map.on('zoom', this.handleZoom),
            map.on('zoomanim', ({center, noUpdate, zoom}) => this.setView(center, zoom, true, noUpdate)),
            map.on('moveend', this.handleMoveEnd),
        ];
        if (!isMobile()) {
            this.disposers.push(map.on('move', this.handleMove));
        }

        this.handleZoom();
    }

    remove() {
        this.disposers.forEach((dispose) => dispose());
        cancelAnimationFrame(this.fadeFrame);
        clearTimeout(this.pruneTimer);
        clearTimeout(this.updateTimer);
        this.clear();
        this.container.remove();
    }

    clear = () => {
        this.tiles.forEach((tile, key) => this.removeTile(key));
        this.levels.forEach(({element}) => element.remove());
        this.levels.clear();
    };

    handleZoom = (event?: MapEvent) => {
        const pinch = !!event?.pinch;
        this.setView(this.map.getCenter(), this.map.zoom, pinch, pinch);
    };

    handleMoveEnd = () => {
        if (!this.map.animating) {
            this.update();
        }
    };

    /** updates immediately, but not more often than the interval */
    handleMove = () => {
        if (this.updateTimer) {
            this.updateQueued = true;

            return;
        }

        this.handleMoveEnd();
        this.updateTimer = setTimeout(() => {
            this.updateTimer = undefined;
            if (this.updateQueued) {
                this.updateQueued = false;
                this.handleMove();
            }
        }, UPDATE_INTERVAL);
    };

    setView(center: LatLng, zoom: number, keepTiles: boolean, noUpdate?: boolean) {
        const roundedZoom = Math.round(zoom);
        const tileZoom = roundedZoom >= MIN_ZOOM && roundedZoom <= MAX_ZOOM ? roundedZoom : undefined;

        if (!noUpdate || tileZoom !== this.zoom) {
            this.zoom = tileZoom;
            this.abortLoading();
            if (tileZoom !== undefined) {
                this.updateLevels(tileZoom);
                this.update(center);
            }
            if (!keepTiles) {
                this.prune();
            }
            this.keepTiles = keepTiles;
        }

        this.levels.forEach((level, levelZoom) => this.transformLevel(level, levelZoom, center, zoom));
    }

    abortLoading() {
        this.tiles.forEach(({element, z}, key) => {
            if (z !== this.zoom && !element.complete) {
                this.removeTile(key);
            }
        });
    }

    updateLevels(newZoom: number) {
        this.levels.forEach(({element}, zoom) => {
            if (element.childElementCount || zoom === newZoom) {
                element.style.zIndex = String(MAX_ZOOM - Math.abs(newZoom - zoom));
            } else {
                element.remove();
                this.levels.delete(zoom);
            }
        });

        if (!this.levels.has(newZoom)) {
            const {map} = this;
            const element = createElement('div', 'leaflet-tile-container leaflet-zoom-animated', this.container);
            element.style.zIndex = String(MAX_ZOOM);
            const level = {element, origin: round(project(unproject(map.pixelOrigin, map.zoom), newZoom))};
            this.levels.set(newZoom, level);
            this.transformLevel(level, newZoom, map.getCenter(), map.zoom);
            // the browser has to know the start of the transition
            void element.offsetWidth;
        }
    }

    transformLevel({element, origin}: Level, levelZoom: number, center: LatLng, zoom: number) {
        const scale = zoomScale(zoom, levelZoom);
        setTransform(
            element,
            round(subtract(multiply(origin, scale), this.map.getNewPixelOrigin(center, zoom))),
            scale
        );
    }

    /** loads the missing tiles of the visible area, the ones in the middle first */
    update(center: LatLng = this.map.getCenter()) {
        const {levels, map, tiles, zoom} = this;
        const level = zoom !== undefined && levels.get(zoom);

        if (zoom === undefined || !level) {
            return;
        }

        if (Math.abs(map.zoom - zoom) > 1) {
            this.setView(center, map.zoom, false);

            return;
        }

        const mapZoom = map.zoomAnimation ? Math.max(map.zoomAnimation.zoom, map.zoom) : map.zoom;
        const pixelCenter = apply(project(center, zoom), Math.floor);
        const halfSize = multiply(map.getSize(), 0.5 / zoomScale(mapZoom, zoom));
        const min = apply(multiply(subtract(pixelCenter, halfSize), 1 / TILE_SIZE), Math.floor);
        const max = apply(multiply(add(pixelCenter, halfSize), 1 / TILE_SIZE), (value) => Math.ceil(value) - 1);
        const middle = multiply(add(min, max), 0.5);
        const count = Math.pow(2, zoom);
        const queue: Point[] = [];

        tiles.forEach((tile) => {
            if (
                tile.z !== zoom
                || tile.x < min.x - KEEP_BUFFER || tile.x > max.x + KEEP_BUFFER
                || tile.y < min.y - KEEP_BUFFER || tile.y > max.y + KEEP_BUFFER
            ) {
                tile.current = false;
            }
        });

        for (let y = Math.max(min.y, 0); y <= Math.min(max.y, count - 1); y++) {
            for (let x = min.x; x <= max.x; x++) {
                const tile = tiles.get(getKey(x, y, zoom));
                if (tile) {
                    tile.current = true;
                } else {
                    queue.push(point(x, y));
                }
            }
        }

        const getDistance = (tile: Point) => length(subtract(tile, middle));
        const fragment = document.createDocumentFragment();
        queue.sort((a, b) => getDistance(a) - getDistance(b));
        queue.forEach((tile) => this.addTile(tile, zoom, level, fragment));
        level.element.appendChild(fragment);
    }

    addTile({x, y}: Point, zoom: number, level: Level, parent: Node) {
        const count = Math.pow(2, zoom);
        // the world repeats itself horizontally
        const urlX = ((x % count) + count) % count;
        const parameters: Record<string, string | number> = {
            r: isRetina() ? '@2x' : '',
            s: SUBDOMAINS[(urlX + y) % SUBDOMAINS.length],
            x: urlX,
            y,
            z: zoom,
        };
        const element = document.createElement('img');
        const key = getKey(x, y, zoom);
        const tile: Tile = {current: true, element, x, y, z: zoom};

        element.onload = () => this.handleTileReady(tile, true);
        element.onerror = () => this.handleTileReady(tile, false);
        element.alt = '';
        element.src = this.url.replace(/{(\w)}/g, (match, name) => String(parameters[name]));
        element.className = 'leaflet-tile';
        element.style.width = element.style.height = TILE_SIZE + 'px';
        setTransform(element, subtract(multiply(point(x, y), TILE_SIZE), level.origin));

        this.tiles.set(key, tile);
        parent.appendChild(element);
    }

    handleTileReady(tile: Tile, success: boolean) {
        tile.loaded = Date.now();
        tile.element.style.opacity = '0';
        if (success) {
            tile.element.classList.add('leaflet-tile-loaded');
        }
        cancelAnimationFrame(this.fadeFrame);
        this.fadeFrame = requestAnimationFrame(this.fade);

        if ([...this.tiles.values()].every(({loaded}) => loaded)) {
            clearTimeout(this.pruneTimer);
            this.pruneTimer = setTimeout(this.prune, PRUNE_DELAY);
        }
    }

    fade = () => {
        let fading = false;
        let prune = false;

        this.tiles.forEach((tile) => {
            if (!tile.current || !tile.loaded) {
                return;
            }

            const opacity = Math.min(1, (Date.now() - tile.loaded) / FADE_DURATION);
            tile.element.style.opacity = String(opacity);

            if (opacity < 1) {
                fading = true;
            } else {
                prune ||= !!tile.active;
                tile.active = true;
            }
        });

        if (prune && !this.keepTiles) {
            this.prune();
        }

        if (fading) {
            cancelAnimationFrame(this.fadeFrame);
            this.fadeFrame = requestAnimationFrame(this.fade);
        }
    };

    /** removes the tiles which are neither visible nor a replacement for visible ones that are still loading */
    prune = () => {
        const {map, tiles} = this;

        // while the map is pinched beyond the zoom limits
        if (map.zoom < MIN_ZOOM || map.zoom > MAX_ZOOM) {
            tiles.forEach((tile, key) => this.removeTile(key));

            return;
        }

        tiles.forEach((tile) => {
            tile.retain = tile.current;
        });
        tiles.forEach(({active, current, x, y, z}) => {
            if (current && !active && !this.retainParent(x, y, z, z - 5)) {
                this.retainChildren(x, y, z, z + 2);
            }
        });
        tiles.forEach(({retain}, key) => {
            if (!retain) {
                this.removeTile(key);
            }
        });
    };

    /** returns true if the tile covers its area completely */
    retain(x: number, y: number, z: number) {
        const tile = this.tiles.get(getKey(x, y, z));

        if (tile?.loaded) {
            tile.retain = true;
        }

        return !!tile?.active;
    }

    retainParent(childX: number, childY: number, childZ: number, minZoom: number): boolean {
        const x = Math.floor(childX / 2);
        const y = Math.floor(childY / 2);
        const z = childZ - 1;

        return this.retain(x, y, z) || (z > minZoom && this.retainParent(x, y, z, minZoom));
    }

    retainChildren(parentX: number, parentY: number, parentZ: number, maxZoom: number) {
        const z = parentZ + 1;

        for (let x = 2 * parentX; x < 2 * parentX + 2; x++) {
            for (let y = 2 * parentY; y < 2 * parentY + 2; y++) {
                if (!this.retain(x, y, z) && z < maxZoom) {
                    this.retainChildren(x, y, z, maxZoom);
                }
            }
        }
    }

    removeTile(key: string) {
        const {element} = this.tiles.get(key)!;

        // cancels the request
        element.onload = element.onerror = null;
        element.src = EMPTY_IMAGE;
        element.remove();
        this.tiles.delete(key);
    }
}
