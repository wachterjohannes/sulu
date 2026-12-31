import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {MapContext} from './MapContext';
import SlippyMap from './SlippyMap';
import type {MapOptions, Position} from './SlippyMap';
import type {ReactNode} from 'react';
import './map.scss';

type Props = MapOptions & {
    /** only for the first rendering, use "setView" of the map afterwards */
    center: Position,
    children?: ReactNode,
    className?: string,
    whenCreated?: (map: SlippyMap) => void,
    /** only for the first rendering, use "setView" of the map afterwards */
    zoom: number,
};

export default function MapContainer({center, children, className, whenCreated, zoom, ...options}: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [map, setMap] = useState<SlippyMap | null>(null);
    // the map adds its own classes to the element
    const [initialClassName] = useState(className);

    useLayoutEffect(() => {
        const map = new SlippyMap(containerRef.current!, center, zoom, options);
        setMap(map);

        return () => map.remove();
        // the props are only used for the first rendering, like in react-leaflet
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // after the children have been added
    useEffect(() => {
        if (map) {
            whenCreated?.(map);
        }
        // must be called only once per map
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map]);

    return (
        <div className={initialClassName} ref={containerRef}>
            {map && <MapContext.Provider value={map}>{children}</MapContext.Provider>}
        </div>
    );
}
