import {createContext} from 'react';
import type {LatLng} from './geometry';
import type SlippyMap from './SlippyMap';

export const MapContext = createContext<SlippyMap | null>(null);

/** the position of the marker around a tooltip, and its icon */
export const MarkerContext = createContext<{icon: HTMLElement, latLng: LatLng} | null>(null);
