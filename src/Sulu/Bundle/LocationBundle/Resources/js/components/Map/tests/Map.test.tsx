import React from 'react';
import {act, render} from '@testing-library/react';
import {MapContainer, Marker, TileLayer, Tooltip} from '..';
import type {SlippyMap} from '..';

const URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

function getElement(container: HTMLElement, selector: string): HTMLElement {
    const element = container.querySelector<HTMLElement>(selector);

    if (!element) {
        throw new Error(`Expected element for selector "${selector}"`);
    }

    return element;
}

function renderMap(props: Partial<React.ComponentProps<typeof MapContainer>> = {}) {
    const createdSpy = jest.fn();
    const view = render(
        <MapContainer
            attributionControl={false}
            center={[47.4125, 9.7417]}
            className="map"
            whenCreated={createdSpy}
            zoom={12}
            {...props}
        />
    );

    const map: SlippyMap = createdSpy.mock.calls[0][0];

    return {...view, map};
}

test('Should request the tiles around the center', () => {
    const {container} = renderMap({children: <TileLayer url={URL} />});
    const urls = Array.from(container.querySelectorAll<HTMLImageElement>('.leaflet-tile')).map(({src}) => src);

    // 9.7417 / 47.4125 is on tile 2158 / 1434 of zoom level 12
    expect(urls.some((url) => /^https:\/\/[abc]\.tile\.openstreetmap\.org\/12\/2158\/1434\.png$/.test(url))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
});

test('Should use the classes of leaflet and add the zoom buttons by default', () => {
    const {container} = renderMap();

    expect(getElement(container, '.map')).toHaveClass('leaflet-container');
    expect(container.querySelector('.leaflet-map-pane')).toBeInTheDocument();
    expect(container.querySelector('.leaflet-control-zoom-in')).toBeInTheDocument();
    expect(container.querySelector('.leaflet-control-zoom-out')).toBeInTheDocument();
});

test('Should not add the zoom buttons if they are disabled', () => {
    const {container} = renderMap({zoomControl: false});

    expect(container.querySelector('.leaflet-control-zoom')).not.toBeInTheDocument();
});

test('Should move the map and fire the events', () => {
    const {map} = renderMap();
    const moveEndSpy = jest.fn();
    const removedSpy = jest.fn();
    map.on('moveend', moveEndSpy);
    map.on('moveend', removedSpy)();

    act(() => {
        map.setView([10, 20], 5);
        jest.runAllTimers();
    });

    expect(moveEndSpy).toHaveBeenCalled();
    expect(removedSpy).not.toHaveBeenCalled();
    expect(map.getCenter().lat).toBeCloseTo(10, 1);
    expect(map.getCenter().lng).toBeCloseTo(20, 1);
});

test('Should show a marker with a permanent tooltip', () => {
    const {container} = renderMap({
        children: (
            <Marker interactive={false} position={[47.4125, 9.7417]}>
                <Tooltip className="tooltip" permanent={true}>Sulu</Tooltip>
            </Marker>
        ),
    });

    expect(getElement(container, '.leaflet-marker-icon')).not.toHaveClass('leaflet-interactive');
    expect(container.querySelector('.leaflet-marker-shadow')).toBeInTheDocument();
    expect(getElement(container, '.leaflet-tooltip')).toHaveClass('tooltip');
    expect(getElement(container, '.leaflet-tooltip')).toHaveTextContent('Sulu');
});

test('Should call the handlers when the marker is dragged', () => {
    const dragSpy = jest.fn();
    const dragEndSpy = jest.fn();
    const {container} = renderMap({
        children: (
            <Marker
                draggable={true}
                eventHandlers={{drag: dragSpy, dragend: dragEndSpy}}
                position={[47.4125, 9.7417]}
            />
        ),
    });
    const icon = getElement(container, '.leaflet-marker-icon');

    act(() => {
        // jsdom has no pointer events with coordinates
        const dispatch = (element: EventTarget, type: string, clientX: number) => element.dispatchEvent(
            new MouseEvent(type, {bubbles: true, button: 0, buttons: 1, clientX, clientY: 150})
        );
        dispatch(icon, 'pointerdown', 200);
        dispatch(document, 'pointermove', 240);
        jest.runAllTimers();
        dispatch(document, 'pointerup', 240);
    });

    expect(dragSpy).toHaveBeenCalled();
    expect(dragSpy.mock.lastCall[0].latlng.lng).toBeGreaterThan(9.7417);
    expect(dragSpy.mock.lastCall[0].latlng.lat).toBeCloseTo(47.4125, 2);
    expect(dragEndSpy).toHaveBeenCalledTimes(1);
});

test('Should pan with one finger and zoom with two', () => {
    const {container, map} = renderMap();
    const element = getElement(container, '.map');
    const dispatch = (type: string, ...points: Array<[number, number]>) => {
        const touches = points.map(
            ([clientX, clientY], identifier) => ({clientX, clientY, identifier, target: element})
        );
        element.dispatchEvent(
            Object.assign(new Event(type, {bubbles: true, cancelable: true}), {changedTouches: touches, touches})
        );
    };

    act(() => {
        dispatch('touchstart', [200, 150]);
        dispatch('touchmove', [150, 150]);
        jest.advanceTimersByTime(100);
        dispatch('touchend', [150, 150]);
        jest.runAllTimers();
    });

    expect(map.getCenter().lng).toBeGreaterThan(9.7417);
    expect(map.getCenter().lat).toBeCloseTo(47.4125, 2);
    expect(map.zoom).toBe(12);

    act(() => {
        dispatch('touchstart', [150, 150], [250, 150]);
        dispatch('touchmove', [100, 150], [300, 150]);
        jest.advanceTimersByTime(100);
        dispatch('touchend', [100, 150], [300, 150]);
        jest.runAllTimers();
    });

    expect(map.zoom).toBe(13);
});

test('Should end with the marker in the center after the position has been typed', () => {
    const createdSpy = jest.fn();
    const createMap = (position: [number, number]) => (
        <MapContainer attributionControl={false} center={position} whenCreated={createdSpy} zoom={1}>
            <Marker position={position} />
        </MapContainer>
    );
    const {container, rerender} = render(createMap([0, 0]));
    const map: SlippyMap = createdSpy.mock.calls[0][0];
    const getMarkerPosition = () => {
        const [, x, y] = getElement(container, '.leaflet-marker-icon').style.transform.match(/\((.+)px,(.+)px,/) || [];

        return {x: Number(x) + map.panePosition.x, y: Number(y) + map.panePosition.y};
    };
    const type = (lat: number, lng: number) => act(() => {
        map.setView([lat, lng], 1);
        rerender(createMap([lat, lng]));
    });

    expect(getMarkerPosition()).toEqual({x: 200, y: 150});

    // the map pans by four pixels, until then the marker is right of the center
    type(0, 3);
    expect(getMarkerPosition()).toEqual({x: 204, y: 150});
    act(() => {
        jest.runAllTimers();
    });
    expect(getMarkerPosition()).toEqual({x: 200, y: 150});

    // the next digit interrupts the animation of the previous one
    type(0, 30);
    act(() => {
        jest.advanceTimersByTime(100);
    });
    type(-33, 30);
    act(() => {
        jest.runAllTimers();
    });
    expect(getMarkerPosition()).toEqual({x: 200, y: 150});

    type(0, 0);
    act(() => {
        jest.runAllTimers();
    });
    expect(getMarkerPosition()).toEqual({x: 200, y: 150});
});

test('Should ignore calls after it has been removed', () => {
    const {map, unmount} = renderMap();
    unmount();

    expect(() => map.setView([1, 2], 3)).not.toThrow();
});
