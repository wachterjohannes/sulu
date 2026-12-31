import {useContext, useId, useLayoutEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {add, point, round, subtract} from './geometry';
import {MapContext, MarkerContext} from './MapContext';
import {createElement, setTransform} from './SlippyMap';
import type {Point} from './geometry';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    className?: string,
    /** other tooltips are not supported */
    permanent: true,
};

const ANCHOR = point(16, -28);

/** A permanent tooltip beside the marker around it, on the side with more space. */
export default function Tooltip({children, className}: Props) {
    const map = useContext(MapContext)!;
    const {icon, latLng} = useContext(MarkerContext)!;
    const id = 'leaflet-tooltip-' + useId();
    const [element, setElement] = useState<HTMLElement | null>(null);

    useLayoutEffect(() => {
        const element = createElement(
            'div',
            'leaflet-tooltip ' + (className || '') + ' leaflet-zoom-animated',
            map.panes.tooltip
        );
        element.id = id;
        element.style.opacity = '0.9';
        element.setAttribute('role', 'tooltip');
        icon.setAttribute('aria-describedby', id);
        setElement(element);

        return () => {
            icon.removeAttribute('aria-describedby');
            element.remove();
        };
    }, [className, icon, id, map]);

    useLayoutEffect(() => {
        if (!element) {
            return;
        }

        const place = (position: Point) => {
            const {offsetHeight, offsetWidth} = element;
            const right = position.x < map.latLngToLayerPoint(map.getCenter()).x;
            const offset = round(point(right ? 0 : offsetWidth + ANCHOR.x * 2, offsetHeight / 2));

            element.classList.toggle('leaflet-tooltip-right', right);
            element.classList.toggle('leaflet-tooltip-left', !right);
            setTransform(element, add(subtract(position, offset), ANCHOR));
        };
        const update = () => place(map.latLngToLayerPoint(latLng));
        update();

        const disposers = [
            map.on('zoom', update),
            map.on('viewreset', update),
            map.on('zoomanim', ({center, zoom}) => place(map.latLngToNewLayerPoint(latLng, zoom, center))),
        ];

        return () => disposers.forEach((dispose) => dispose());
    }, [children, element, latLng, map]);

    return element && createPortal(children, element);
}
