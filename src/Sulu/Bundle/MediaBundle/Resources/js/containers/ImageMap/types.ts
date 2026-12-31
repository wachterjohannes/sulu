import type {ReactNode} from 'react';

export type Hotspot = {
    _id?: string,
    hotspot: {
        type: string,
    },
    type: string,
};

export type Value = {
    hotspots: Array<Hotspot>,
    imageId: number | null | undefined,
};

export type RenderHotspotFormCallback = (value: any, type: string, index: number) => ReactNode;
