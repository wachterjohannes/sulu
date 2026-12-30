import type {ReactNode} from 'react';

export type SwitchProps<T> = {
    checked: boolean,
    children?: ReactNode,
    disabled: boolean,
    name?: string,
    value?: T,
};
