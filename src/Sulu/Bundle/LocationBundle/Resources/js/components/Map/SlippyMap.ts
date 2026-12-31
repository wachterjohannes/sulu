/**
 * A small slippy map with the DOM, the look and the interactions of leaflet: panning with inertia, zooming by wheel,
 * double click, keyboard, pinch, box (shift) and buttons, all of them animated.
 *
 * The algorithms are taken from Leaflet 1.9.4, (c) 2010-2023 Volodymyr Agafonkin, (c) 2010-2011 CloudMade,
 * BSD-2-Clause, see LICENSE-leaflet.
 */
import {
    add, apply, fits, length, multiply, point, project, round, scaleZoom, subtract, unproject, zoomScale,
} from './geometry';
import type {LatLng, Point} from './geometry';

export type Position = [number, number];

export type MapOptions = {
    /** the attribution is not supported */
    attributionControl: false,
    doubleClickZoom?: boolean,
    dragging?: boolean,
    keyboard?: boolean,
    scrollWheelZoom?: boolean,
    /** taps are not handled differently from clicks */
    tap?: false,
    zoomControl?: boolean,
};

/** "center", "zoom" and "noUpdate" are only passed for "zoomanim", "pinch" for "zoom" and "move" */
export type MapEvent = {center?: LatLng, noUpdate?: boolean, pinch?: boolean, zoom?: number};
type Listener = (event: any) => void;

export type Draggable = {
    /** receives the new position of the element */
    drag: (position: Point) => void,
    end: () => void,
    getPosition: () => Point,
    start?: () => void,
};

/** the part of a pointer or a touch the gestures need */
type Pointer = {
    button: number,
    clientX: number,
    clientY: number,
    pointerId: number,
    pointerType: string,
    shiftKey: boolean,
    target: EventTarget | null,
};

export const MIN_ZOOM = 0;
export const MAX_ZOOM = 18;

const ANIMATION_DURATION = 250;
const CLICK_TOLERANCE = 3;
const DOUBLE_TAP_DELAY = 200;
const INERTIA_DECELERATION = 3400;
const INERTIA_LINEARITY = 0.2;
const KEYBOARD_PAN_DELTA = 80;
const PAN_KEYS: Record<number, Position> = {37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1]};
const POINTER_EVENTS = {
    down: ['pointerdown', 'touchstart'],
    move: ['pointermove', 'touchmove'],
    up: ['pointerup pointercancel', 'touchend touchcancel'],
};
const WHEEL_DEBOUNCE = 40;
const WHEEL_PIXELS_PER_LEVEL = 60;
const ZOOM_ANIMATION_THRESHOLD = 4;
const ZOOM_IN_KEYS = [187, 107, 61, 171];
const ZOOM_OUT_KEYS = [189, 109, 54, 173];

const ORIGIN = point(0, 0);

const limitZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zoom)));
const preventDefault = (event: Event) => event.preventDefault();
const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
};

export const isRetina = () => window.devicePixelRatio > 1;

export const createElement = <K extends keyof HTMLElementTagNameMap>(
    name: K,
    className: string,
    parent?: HTMLElement
): HTMLElementTagNameMap[K] => {
    const element = document.createElement(name);
    element.className = className;
    parent?.appendChild(element);

    return element;
};

export const setTransform = (element: HTMLElement, {x, y}: Point, scale?: number) => {
    element.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)' + (scale ? ' scale(' + scale + ')' : '');
};

const toLatLng = ([lat, lng]: Position): LatLng => ({lat: Number(lat) || 0, lng: Number(lng) || 0});

const getWheelDelta = ({deltaMode, deltaY}: WheelEvent) => {
    if (deltaMode) {
        return -deltaY * (deltaMode === 1 ? 20 : 60);
    }

    const {platform, userAgent} = navigator;
    // chrome on linux reports one, macs three and everything else two physical pixels per scrolled pixel
    const factor = platform.startsWith('Linux') && /chrome/i.test(userAgent) ? 1 : platform.startsWith('Mac') ? 3 : 2;

    return -deltaY / (factor * (window.devicePixelRatio || 0.5));
};

export default class SlippyMap {
    container: HTMLElement;
    controls: HTMLElement;
    panes: Record<'map' | 'marker' | 'overlay' | 'popup' | 'shadow' | 'tile' | 'tooltip', HTMLElement>;
    /** offset of the map pane, changed by panning */
    panePosition: Point = ORIGIN;
    /** pixel of the world at the top left of the map pane */
    pixelOrigin: Point = ORIGIN;
    zoom: number;
    animating: boolean = false;

    options: MapOptions;
    center: LatLng;
    size: Point | undefined;
    removed: boolean = false;
    listeners: Record<string, Set<Listener>> = {};
    disposers: Array<() => void> = [];
    zoomAnimation: {center: LatLng, zoom: number, zoomed: boolean} | undefined;
    zoomTimer: ReturnType<typeof setTimeout>;
    resizeTimer: ReturnType<typeof setTimeout>;
    resizeFrame: number;
    panFrame: number;
    /** finishes a running pan animation */
    finishPan: (() => void) | undefined;
    /** ends the current drag, box or pinch */
    finishGesture: ((cancelled?: boolean) => void) | undefined;

    constructor(container: HTMLElement, center: Position, zoom: number, options: MapOptions) {
        this.container = container;
        this.options = options;

        const {classList, style} = container;
        classList.add('leaflet-container', 'leaflet-touch');
        if (isRetina()) {
            classList.add('leaflet-retina');
        }
        if (/^(?!.*chrome).*safari/i.test(navigator.userAgent)) {
            classList.add('leaflet-safari');
        }
        classList.add('leaflet-fade-anim');
        if (!['absolute', 'fixed', 'relative', 'sticky'].includes(getComputedStyle(container).position)) {
            style.position = 'relative';
        }

        const map = createElement('div', 'leaflet-pane leaflet-map-pane', container);
        const createPane = (name: string) => createElement('div', 'leaflet-pane leaflet-' + name + '-pane', map);
        this.panes = {
            map,
            tile: createPane('tile'),
            overlay: createPane('overlay'),
            shadow: createPane('shadow'),
            marker: createPane('marker'),
            tooltip: createPane('tooltip'),
            popup: createPane('popup'),
        };

        this.zoom = limitZoom(zoom);
        this.resetView(toLatLng(center), this.zoom);
        this.initControls();
        this.initInteractions();
    }

    on(type: string, listener: Listener) {
        const listeners = this.listeners[type] ||= new Set();
        listeners.add(listener);

        return () => {
            listeners.delete(listener);
        };
    }

    fire(type: string, event: MapEvent = {}) {
        this.listeners[type]?.forEach((listener) => listener(event));
    }

    listen(target: EventTarget, types: string, listener: (event: any) => void, options?: AddEventListenerOptions) {
        const dispose = () => types.split(' ').forEach((type) => target.removeEventListener(type, listener, options));
        types.split(' ').forEach((type) => target.addEventListener(type, listener, options));

        return dispose;
    }

    /** calls the listener for the mouse, the pen and every finger */
    listenPointer(
        target: EventTarget,
        type: keyof typeof POINTER_EVENTS,
        listener: (pointer: Pointer) => void,
        options?: AddEventListenerOptions
    ) {
        const [pointerTypes, touchTypes] = POINTER_EVENTS[type];
        // The browser holds "touchmove" back until the finger has clearly moved, so a trembling finger is still a tap.
        // This is not the case for "pointermove", which is only used if there are no touch events.
        const hasTouchEvents = 'ontouchstart' in window;
        const disposePointer = this.listen(target, pointerTypes, (event: PointerEvent) => {
            if (!hasTouchEvents || event.pointerType !== 'touch') {
                listener(event);
            }
        }, options);
        const disposeTouch = this.listen(target, touchTypes, ({changedTouches, shiftKey}: TouchEvent) => {
            Array.from(changedTouches).forEach(({clientX, clientY, identifier, target}) => listener({
                button: 0, clientX, clientY, pointerId: identifier, pointerType: 'touch', shiftKey, target,
            }));
        }, options);

        return () => {
            disposePointer();
            disposeTouch();
        };
    }

    remove() {
        this.removed = true;
        this.listeners = {};
        this.finishGesture?.(true);
        this.stop();
        clearTimeout(this.zoomTimer);
        clearTimeout(this.resizeTimer);
        cancelAnimationFrame(this.resizeFrame);
        this.disposers.forEach((dispose) => dispose());
        this.panes.map.remove();
        this.controls.remove();
    }

    // Geometry

    getSize(): Point {
        return this.size ||= point(this.container.clientWidth, this.container.clientHeight);
    }

    getCenter(): LatLng {
        return this.panePosition.x || this.panePosition.y
            ? this.containerPointToLatLng(multiply(this.getSize(), 0.5))
            : this.center;
    }

    getNewPixelOrigin(center: LatLng, zoom: number): Point {
        return round(add(subtract(project(center, zoom), multiply(this.getSize(), 0.5)), this.panePosition));
    }

    latLngToLayerPoint(latLng: LatLng): Point {
        return subtract(round(project(latLng, this.zoom)), this.pixelOrigin);
    }

    latLngToNewLayerPoint(latLng: LatLng, zoom: number, center: LatLng): Point {
        return subtract(project(latLng, zoom), this.getNewPixelOrigin(center, zoom));
    }

    layerPointToLatLng(layerPoint: Point): LatLng {
        return unproject(add(layerPoint, this.pixelOrigin), this.zoom);
    }

    containerPointToLatLng(containerPoint: Point): LatLng {
        return this.layerPointToLatLng(subtract(containerPoint, this.panePosition));
    }

    /** the scale of the container on the screen, e.g. because of the animation of an overlay */
    getScale(): Point {
        const {width, height} = this.container.getBoundingClientRect();

        return point(width / this.container.offsetWidth || 1, height / this.container.offsetHeight || 1);
    }

    getContainerPoint({clientX, clientY}: {clientX: number, clientY: number}): Point {
        const {left, top} = this.container.getBoundingClientRect();
        const scale = this.getScale();

        return point(
            (clientX - left) / scale.x - this.container.clientLeft,
            (clientY - top) / scale.y - this.container.clientTop
        );
    }

    // View

    setPanePosition(position: Point) {
        this.panePosition = position;
        setTransform(this.panes.map, position);
    }

    setView(position: Position, zoom: number) {
        if (!this.removed) {
            this.moveTo(toLatLng(position), limitZoom(zoom));
        }
    }

    moveTo(center: LatLng, zoom: number) {
        this.stop();

        if (zoom !== this.zoom ? this.tryAnimatedZoom(center, zoom) : this.tryAnimatedPan(center)) {
            clearTimeout(this.resizeTimer);

            return;
        }

        this.resetView(center, zoom);
    }

    resetView(center: LatLng, zoom: number) {
        this.setPanePosition(ORIGIN);
        this.fire('viewprereset');
        this.move(center, zoom);
        this.fire('zoomend');
        this.fire('moveend');
        this.fire('viewreset');
    }

    setZoom(zoom: number) {
        this.moveTo(this.getCenter(), limitZoom(zoom));
    }

    setZoomAround(containerPoint: Point, zoom: number) {
        const newZoom = limitZoom(zoom);
        const viewHalf = multiply(this.getSize(), 0.5);
        const offset = multiply(subtract(containerPoint, viewHalf), 1 - 1 / zoomScale(newZoom, this.zoom));

        this.moveTo(this.containerPointToLatLng(add(viewHalf, offset)), newZoom);
    }

    move(center: LatLng, zoom: number, event?: MapEvent) {
        const zoomed = this.zoom !== zoom;
        this.zoom = zoom;
        this.center = center;
        this.pixelOrigin = this.getNewPixelOrigin(center, zoom);

        if (zoomed || event) {
            this.fire('zoom', event);
        }
        this.fire('move', event);
    }

    /** stops panning */
    stop() {
        this.finishPan?.();
        cancelAnimationFrame(this.panFrame);
    }

    tryAnimatedPan(center: LatLng) {
        const offset = apply(this.getCenterOffset(center), Math.trunc);

        if (!fits(offset, this.getSize())) {
            return false;
        }

        this.panBy(offset);

        return true;
    }

    getCenterOffset(center: LatLng): Point {
        return subtract(add(this.latLngToLayerPoint(center), this.panePosition), multiply(this.getSize(), 0.5));
    }

    panBy(newOffset: Point, duration: number = ANIMATION_DURATION, linearity: number = 0.5, force: boolean = false) {
        const offset = round(newOffset);

        if (!offset.x && !offset.y) {
            this.fire('moveend');

            return;
        }

        if (!force && !fits(offset, this.getSize())) {
            this.resetView(unproject(add(project(this.getCenter(), this.zoom), offset), this.zoom), this.zoom);

            return;
        }

        this.stop();

        const start = this.panePosition;
        const startTime = Date.now();
        const {classList} = this.panes.map;
        const step = (progress: number, rounded?: boolean) => {
            const position = subtract(start, multiply(offset, 1 - Math.pow(1 - progress, 1 / linearity)));
            this.setPanePosition(rounded ? round(position) : position);
            this.fire('move');
        };
        const complete = () => {
            this.finishPan = undefined;
            cancelAnimationFrame(this.panFrame);
            classList.remove('leaflet-pan-anim');
            this.fire('moveend');
        };
        const animate = () => {
            const progress = (Date.now() - startTime) / duration;

            if (progress < 1) {
                this.panFrame = requestAnimationFrame(animate);
                step(progress);
            } else {
                step(1);
                complete();
            }
        };

        classList.add('leaflet-pan-anim');
        this.finishPan = () => {
            step(Math.min((Date.now() - startTime) / duration, 1), true);
            complete();
        };
        animate();
    }

    /** moves the map as little as possible to show the marker at the given position */
    panInside(latLng: LatLng, paddingTopLeft: Point, paddingBottomRight: Point) {
        const position = add(this.latLngToLayerPoint(latLng), this.panePosition);
        const end = subtract(this.getSize(), paddingBottomRight);
        const getOffset = (value: number, min: number, max: number) => (
            value < min ? value - min : value > max ? value - max : 0
        );
        const offset = point(
            getOffset(position.x, paddingTopLeft.x, end.x),
            getOffset(position.y, paddingTopLeft.y, end.y)
        );

        if (offset.x || offset.y) {
            this.moveTo(unproject(add(project(this.getCenter(), this.zoom), offset), this.zoom), this.zoom);
        }
    }

    tryAnimatedZoom(center: LatLng, zoom: number) {
        if (this.animating) {
            return true;
        }

        const offset = multiply(this.getCenterOffset(center), 1 / (1 - 1 / zoomScale(zoom, this.zoom)));
        if (Math.abs(zoom - this.zoom) > ZOOM_ANIMATION_THRESHOLD || !fits(offset, this.getSize())) {
            return false;
        }

        requestAnimationFrame(() => {
            if (!this.removed) {
                this.animateZoom(center, zoom);
            }
        });

        return true;
    }

    /** the elements are moved by a CSS transition */
    animateZoom(center: LatLng, zoom: number, noUpdate?: boolean) {
        const zoomed = this.zoom !== zoom;

        this.animating = true;
        this.zoomAnimation = {center, zoom, zoomed: this.zoomAnimation?.zoomed || zoomed};
        this.panes.map.classList.add('leaflet-zoom-anim');
        this.fire('zoomanim', {center, noUpdate, zoom});
        this.applyZoomAnimation();
        clearTimeout(this.zoomTimer);
        this.zoomTimer = setTimeout(this.handleZoomAnimationEnd, ANIMATION_DURATION);
    }

    applyZoomAnimation() {
        const {center, zoom} = this.zoomAnimation!;
        this.zoom = zoom;
        this.center = center;
        this.pixelOrigin = this.getNewPixelOrigin(center, zoom);
    }

    handleZoomAnimationEnd = () => {
        const {zoomed} = this.zoomAnimation!;

        this.panes.map.classList.remove('leaflet-zoom-anim');
        this.animating = false;
        this.applyZoomAnimation();
        this.zoomAnimation = undefined;

        if (zoomed) {
            this.fire('zoom');
        }
        this.fire('move');
        this.fire('zoomend');
        this.fire('moveend');
    };

    handleResize = () => {
        cancelAnimationFrame(this.resizeFrame);
        this.resizeFrame = requestAnimationFrame(() => {
            const oldSize = this.getSize();
            const center = this.getCenter();
            this.size = undefined;
            const half = (size: Point) => round(multiply(size, 0.5));
            const offset = subtract(half(oldSize), half(this.getSize()));

            if (offset.x || offset.y) {
                this.center = center;
                this.setPanePosition(subtract(this.panePosition, offset));
                this.fire('move');
                clearTimeout(this.resizeTimer);
                this.resizeTimer = setTimeout(() => this.fire('moveend'), 200);
            }
        });
    };

    // Controls

    initControls() {
        const controls = this.controls = createElement('div', 'leaflet-control-container', this.container);
        const [corner] = ['top leaflet-left', 'top leaflet-right', 'bottom leaflet-left', 'bottom leaflet-right']
            .map((position) => createElement('div', 'leaflet-' + position, controls));

        if (this.options.zoomControl === false) {
            return;
        }

        const bar = createElement('div', 'leaflet-control-zoom leaflet-bar leaflet-control', corner);
        const createButton = (name: string, text: string, direction: number, limit: number) => {
            const button = createElement('a', 'leaflet-control-zoom-' + name, bar);
            button.innerHTML = '<span aria-hidden="true">' + text + '</span>';
            button.href = '#';
            button.title = 'Zoom ' + name;
            button.setAttribute('role', 'button');
            button.setAttribute('aria-label', button.title);

            this.listen(button, 'dblclick contextmenu mousedown pointerdown touchstart', (event) => {
                event.stopPropagation();
            });
            this.listen(button, 'click', (event) => {
                stop(event);
                if (this.zoom !== limit) {
                    this.setZoom(this.zoom + direction * (event.shiftKey ? 3 : 1));
                }
                // not if the button has been pressed with the keyboard
                if (event.screenX > 0 && event.screenY > 0) {
                    this.container.focus();
                }
            });

            const updateDisabled = () => {
                const disabled = this.zoom === limit;
                button.classList.toggle('leaflet-disabled', disabled);
                button.setAttribute('aria-disabled', String(disabled));
            };
            updateDisabled();
            this.on('zoomend', updateDisabled);
        };

        createButton('in', '+', 1, MAX_ZOOM);
        createButton('out', '&#x2212;', -1, MIN_ZOOM);
    }

    // Interactions

    initInteractions() {
        const {container, disposers, options} = this;
        const {classList} = container;

        disposers.push(this.listen(window, 'resize', this.handleResize));

        this.listen(container, 'scroll', () => {
            container.scrollTop = 0;
            container.scrollLeft = 0;
        });
        this.listen(container, 'mousedown', this.preventOutline);

        if (options.keyboard !== false) {
            container.tabIndex = 0;
            this.listen(container, 'mousedown', () => {
                container.focus({preventScroll: true});
            });
            disposers.push(this.listen(document, 'keydown', this.handleKeyDown));
        }

        if (options.scrollWheelZoom !== false) {
            this.initWheel();
        }

        if (options.doubleClickZoom !== false) {
            let lastTap = 0;
            let lastDoubleTap = 0;
            const zoomIn = (event: MouseEvent) => {
                this.setZoomAround(this.getContainerPoint(event), this.zoom + (event.shiftKey ? -1 : 1));
            };
            // not every browser fires "dblclick" for touches, the ones that do must not zoom twice
            this.listen(container, 'dblclick', (event) => {
                if (event.timeStamp - lastDoubleTap > 2 * DOUBLE_TAP_DELAY) {
                    zoomIn(event);
                }
            });
            this.listen(container, 'click', (event: PointerEvent) => {
                if (event.pointerType === 'mouse' || event.detail !== 1) {
                    return;
                }
                if (event.timeStamp - lastTap <= DOUBLE_TAP_DELAY) {
                    lastDoubleTap = event.timeStamp;
                    zoomIn(event);
                }
                lastTap = event.timeStamp;
            });
        }

        if (options.dragging !== false) {
            classList.add('leaflet-grab', 'leaflet-touch-drag');
        }
        classList.add('leaflet-touch-zoom');
        this.initPointers();
    }

    preventOutline = (event: MouseEvent) => {
        const element = (event.target as HTMLElement).closest<HTMLElement>('[tabindex], a');

        if (element) {
            const {outlineStyle} = element.style;
            element.style.outlineStyle = 'none';
            window.addEventListener('keydown', () => {
                element.style.outlineStyle = outlineStyle === 'none' ? '' : outlineStyle;
            }, {once: true});
        }
    };

    handleKeyDown = (event: KeyboardEvent) => {
        const {altKey, ctrlKey, keyCode, metaKey, shiftKey} = event;

        if (document.activeElement !== this.container || altKey || ctrlKey || metaKey) {
            return;
        }

        const factor = shiftKey ? 3 : 1;

        if (keyCode in PAN_KEYS) {
            if (!this.finishPan) {
                const [x, y] = PAN_KEYS[keyCode];
                this.panBy(multiply(point(x, y), KEYBOARD_PAN_DELTA * factor));
            }
        } else if (ZOOM_IN_KEYS.includes(keyCode)) {
            this.setZoom(this.zoom + factor);
        } else if (ZOOM_OUT_KEYS.includes(keyCode)) {
            this.setZoom(this.zoom - factor);
        } else {
            return;
        }

        stop(event);
    };

    initWheel() {
        let delta = 0;
        let position: Point;
        let startTime = 0;
        let timer: ReturnType<typeof setTimeout>;

        const performZoom = () => {
            this.stop();

            const exponent = Math.abs(delta / (WHEEL_PIXELS_PER_LEVEL * 4));
            const levels = Math.ceil(4 * Math.log(2 / (1 + Math.exp(-exponent))) / Math.LN2);
            const zoom = limitZoom(this.zoom + (delta > 0 ? levels : -levels));
            delta = 0;
            startTime = 0;

            if (zoom !== this.zoom) {
                this.setZoomAround(position, zoom);
            }
        };

        this.listen(this.container, 'wheel', (event: WheelEvent) => {
            delta += getWheelDelta(event);
            position = this.getContainerPoint(event);
            startTime ||= Date.now();
            clearTimeout(timer);
            timer = setTimeout(performZoom, Math.max(WHEEL_DEBOUNCE - (Date.now() - startTime), 0));
            stop(event);
        }, {passive: false});
        this.disposers.push(() => clearTimeout(timer));
    }

    /** makes an element draggable, the pan of the map is ignored while it is dragged */
    addDraggable(element: HTMLElement, draggable: Draggable) {
        return this.listenPointer(element, 'down', (event) => this.startDrag(event, draggable));
    }

    initPointers() {
        const {container} = this;
        const touches = new Map<number, Pointer>();

        // on the container after the listeners of the markers
        this.listenPointer(container, 'down', (event) => {
            if (event.pointerType === 'touch') {
                touches.set(event.pointerId, event);

                if (touches.size > 1) {
                    this.finishGesture?.();
                }
                if (touches.size === 2) {
                    this.startPinch(touches);
                }
                if (touches.size > 1) {
                    return;
                }
            }

            if (event.shiftKey) {
                this.startBox(event);
            } else if (this.options.dragging !== false) {
                this.startDrag(event, this.createMapDrag());
            }
        });
        // the browser must not scroll the page while pinching
        this.listen(container, 'touchstart', (event: TouchEvent) => {
            if (event.touches.length === 2) {
                event.preventDefault();
            }
        }, {passive: false});
        this.disposers.push(
            this.listenPointer(document, 'move', (event) => {
                if (touches.has(event.pointerId)) {
                    touches.set(event.pointerId, event);
                }
            }, {capture: true}),
            this.listenPointer(document, 'up', (event) => {
                touches.delete(event.pointerId);
            }, {capture: true})
        );
    }

    /** calls "move" and "end" until the pointer is released */
    startGesture(event: Pointer, move: (event: Pointer) => void, end: (cancelled?: boolean) => void) {
        const isCurrent = ({pointerId}: Pointer) => pointerId === event.pointerId;
        const disposers = [
            this.listenPointer(document, 'move', (event) => isCurrent(event) && move(event)),
            this.listenPointer(document, 'up', (event) => isCurrent(event) && finish()),
            this.listen(window, 'dragstart selectstart', preventDefault),
        ];
        const finish = this.finishGesture = (cancelled?: boolean) => {
            this.finishGesture = undefined;
            disposers.forEach((dispose) => dispose());
            end(cancelled);
        };
    }

    startDrag(event: Pointer, {drag, end, getPosition, start}: Draggable) {
        // only the left and the middle button
        if (this.finishGesture || event.shiftKey || event.button > 1 || this.animating) {
            return;
        }

        const {classList} = document.body;
        const target = event.target as HTMLElement;
        const startPosition = getPosition();
        const scale = this.getScale();
        let moved = false;

        this.startGesture(event, ({clientX, clientY}) => {
            const x = clientX - event.clientX;
            const y = clientY - event.clientY;

            if (!moved) {
                if (Math.abs(x) + Math.abs(y) < CLICK_TOLERANCE) {
                    return;
                }

                moved = true;
                start?.();
                classList.add('leaflet-dragging');
                target.classList.add('leaflet-drag-target');
            }

            drag(add(startPosition, point(x / scale.x, y / scale.y)));
        }, (cancelled) => {
            classList.remove('leaflet-dragging');
            target.classList.remove('leaflet-drag-target');
            if (moved && !cancelled) {
                end();
            }
        });
    }

    createMapDrag(): Draggable {
        let positions: Array<{position: Point, time: number}> = [];
        const prune = () => {
            const now = Date.now();
            while (positions.length > 1 && now - positions[0].time > 50) {
                positions.shift();
            }
        };

        return {
            getPosition: () => this.panePosition,
            start: () => this.stop(),
            drag: (position) => {
                this.setPanePosition(position);
                positions.push({position, time: Date.now()});
                prune();
                this.fire('move');
            },
            end: () => {
                const enough = positions.length > 1;
                const last = positions[positions.length - 1];
                prune();
                const [first] = positions;
                const seconds = (last.time - first.time) / 1000;
                const speedVector = multiply(subtract(last.position, first.position), INERTIA_LINEARITY / seconds);
                const duration = length(speedVector) / (INERTIA_DECELERATION * INERTIA_LINEARITY);
                const offset = round(multiply(speedVector, -duration / 2));
                positions = [];

                if (enough && seconds && (offset.x || offset.y)) {
                    this.panFrame = requestAnimationFrame(() => {
                        this.panBy(offset, duration * 1000, INERTIA_LINEARITY, true);
                    });
                } else {
                    this.fire('moveend');
                }
            },
        };
    }

    /** zooms to the box which is drawn while the shift key is pressed */
    startBox(event: Pointer) {
        if (event.button > 1 || this.finishGesture) {
            return;
        }

        const {container} = this;
        const start = this.getContainerPoint(event);
        let end: Point;
        let box: HTMLElement | undefined;
        const disposeEscape = this.listen(document, 'keydown', ({keyCode}) => {
            if (keyCode === 27) {
                this.finishGesture?.(true);
            }
        });

        this.startGesture(event, (event) => {
            if (!box) {
                box = createElement('div', 'leaflet-zoom-box', container);
                container.classList.add('leaflet-crosshair');
            }

            end = this.getContainerPoint(event);
            setTransform(box, point(Math.min(start.x, end.x), Math.min(start.y, end.y)));
            box.style.width = Math.abs(start.x - end.x) + 'px';
            box.style.height = Math.abs(start.y - end.y) + 'px';
        }, (cancelled) => {
            disposeEscape();
            if (!box) {
                return;
            }

            box.remove();
            container.classList.remove('leaflet-crosshair');
            if (cancelled) {
                return;
            }

            const size = this.getSize();
            const scale = Math.min(size.x / Math.abs(start.x - end.x), size.y / Math.abs(start.y - end.y));
            // does not jump if it is within 1% of a zoom level
            const zoom = Math.floor(Math.round(scaleZoom(scale, this.zoom) * 100) / 100);
            this.moveTo(this.containerPointToLatLng(multiply(add(start, end), 0.5)), limitZoom(zoom));
        });
    }

    startPinch(touches: Map<number, Pointer>) {
        if (this.animating) {
            return;
        }

        const getPoints = () => [...touches.values()].map((event) => this.getContainerPoint(event));
        const getMiddle = ([first, second]: Point[]) => multiply(add(first, second), 0.5);
        const getDistance = ([first, second]: Point[]) => length(subtract(first, second));
        const startPoints = getPoints();
        const startLatLng = this.containerPointToLatLng(getMiddle(startPoints));
        const startZoom = this.zoom;
        const viewHalf = multiply(this.getSize(), 0.5);
        let center: LatLng | undefined;
        let zoom = startZoom;
        let frame: number;

        this.stop();

        const disposeMove = this.listenPointer(document, 'move', () => {
            const points = getPoints();
            const scale = getDistance(points) / getDistance(startPoints);
            const delta = subtract(getMiddle(points), viewHalf);

            if (scale === 1 && !delta.x && !delta.y) {
                return;
            }

            zoom = scaleZoom(scale, startZoom);
            center = unproject(subtract(project(startLatLng, zoom), delta), zoom);
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => this.move(center!, zoom, {pinch: true}));
        });
        const disposeEnd = this.listenPointer(document, 'up', () => finish());
        const finish = this.finishGesture = (cancelled?: boolean) => {
            this.finishGesture = undefined;
            disposeMove();
            disposeEnd();
            cancelAnimationFrame(frame);

            if (center && !cancelled) {
                this.animateZoom(center, limitZoom(zoom), true);
            }
        };
    }
}
