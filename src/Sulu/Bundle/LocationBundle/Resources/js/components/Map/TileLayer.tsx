import {useContext, useLayoutEffect} from 'react';
import {MapContext} from './MapContext';
import TileGrid from './TileGrid';

type Props = {
    /** with the placeholders {s} (subdomain), {x}, {y}, {z} and {r} ("@2x" for retina displays) */
    url: string,
};

export default function TileLayer({url}: Props) {
    const map = useContext(MapContext)!;

    useLayoutEffect(() => {
        const grid = new TileGrid(map, url);

        return () => grid.remove();
    }, [map, url]);

    return null;
}
