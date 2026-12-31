import type {ReactNode} from 'react';

export type CollapsibleConfig = {
    readonly id?: string | number,
    subtitle?: string,
    title: string,
};

export type CollapsibleActionConfig = {
    icon: string,
    label: string,
    onClick: (index: number) => void,
};

export type CollapsibleMode = 'static' | 'sortable';

export type RenderCollapsibleContentCallback<T extends CollapsibleConfig>
    = (value: T, index: number, expanded: boolean) => ReactNode;
