import React, {useContext, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {point, round} from './geometry';
import {MapContext, MarkerContext} from './MapContext';
import {createElement, isRetina, setTransform} from './SlippyMap';
import type {LatLng, Point} from './geometry';
import type {Position} from './SlippyMap';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    draggable?: boolean,
    eventHandlers?: {
        drag?: (event: {latlng: LatLng}) => void,
        dragend?: () => void,
    },
    interactive?: boolean,
    position: Position,
};

/** Set by the bundle, because the images are only available in the build. */
export const markerIcon = {iconRetinaUrl: '', iconUrl: '', shadowUrl: ''};

const WIDTH = 25;
const HEIGHT = 41;
const SHADOW_WIDTH = 41;
const ANCHOR = point(12, 41);

const createImage = (type: string, url: string, width: number, pane: HTMLElement) => {
    const image = createElement('img', 'leaflet-marker-' + type + ' leaflet-zoom-animated', pane);
    image.src = url;
    image.style.marginLeft = -ANCHOR.x + 'px';
    image.style.marginTop = -ANCHOR.y + 'px';
    image.style.width = width + 'px';
    image.style.height = HEIGHT + 'px';

    return image;
};

export default function Marker(props: Props) {
    const {children, draggable, interactive = true, position} = props;
    const [lat, lng] = position.map((value) => Number(value) || 0);
    const map = useContext(MapContext)!;
    const [marker, setMarker] = useState<{icon: HTMLElement, update: () => void} | null>(null);
    const latLng = useMemo(() => ({lat, lng}), [lat, lng]);
    const latLngRef = useRef(latLng);
    const propsRef = useRef(props);
    propsRef.current = props;

    useLayoutEffect(() => {
        const {iconRetinaUrl, iconUrl, shadowUrl} = markerIcon;
        const icon = createImage('icon', isRetina() ? iconRetinaUrl : iconUrl, WIDTH, map.panes.marker);
        icon.alt = 'Marker';
        icon.tabIndex = 0;
        icon.setAttribute('role', 'button');
        icon.classList.toggle('leaflet-interactive', interactive);
        const shadow = createImage('shadow', shadowUrl, SHADOW_WIDTH, map.panes.shadow);
        shadow.alt = '';

        let iconPosition: Point;
        const setPosition = (position: Point) => {
            iconPosition = position;
            setTransform(icon, position);
            setTransform(shadow, position);
        };
        const place = (position: Point) => {
            setPosition(round(position));
            icon.style.zIndex = String(iconPosition.y);
        };
        const update = () => place(map.latLngToLayerPoint(latLngRef.current));
        update();
        setMarker({icon, update});

        const disposers = [
            map.on('zoom', update),
            map.on('viewreset', update),
            map.on('zoomanim', ({center, zoom}) => place(map.latLngToNewLayerPoint(latLngRef.current, zoom, center))),
        ];

        icon.addEventListener('focus', () => {
            map.panInside(latLngRef.current, ANCHOR, point(WIDTH - ANCHOR.x, HEIGHT - ANCHOR.y));
        });

        if (draggable && interactive) {
            icon.classList.add('leaflet-marker-draggable');
            map.addDraggable(icon, {
                getPosition: () => iconPosition,
                drag: (position) => {
                    setPosition(position);
                    latLngRef.current = map.layerPointToLatLng(position);
                    propsRef.current.eventHandlers?.drag?.({latlng: latLngRef.current});
                },
                end: () => propsRef.current.eventHandlers?.dragend?.(),
            });
        }

        return () => {
            disposers.forEach((dispose) => dispose());
            icon.remove();
            shadow.remove();
        };
    }, [draggable, interactive, map]);

    useLayoutEffect(() => {
        latLngRef.current = latLng;
        marker?.update();
    }, [latLng, marker]);

    const context = useMemo(() => marker && {icon: marker.icon, latLng}, [latLng, marker]);

    return context && <MarkerContext.Provider value={context}>{children}</MarkerContext.Provider>;
}
