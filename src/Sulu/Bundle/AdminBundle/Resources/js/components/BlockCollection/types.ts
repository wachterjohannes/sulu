import type {ButtonActionConfig, DividerActionConfig} from '../Block/types';
import type {ReactNode} from 'react';

export type BlockButtonActionConfig = Omit<ButtonActionConfig, 'onClick'> & {
    onClick: (index: number) => void,
};
export type BlockActionConfig = BlockButtonActionConfig | DividerActionConfig ;

export type RenderBlockContentCallback<T extends string, U extends {type: T}>
    = (value: U, type: T, index: number, expanded: boolean) => ReactNode;

export type BlockMode = 'static' | 'sortable' | 'selectable';

export type Message = {
    icon?: string,
    text: string,
    type: 'success' | 'error' | 'warning' | 'info',
};
