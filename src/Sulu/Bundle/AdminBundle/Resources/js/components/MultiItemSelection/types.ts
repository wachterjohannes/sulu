import type {ReactNode} from 'react';

export type Button<T extends string | number> = {
    disabled?: boolean,
    icon?: string,
    label?: string,
    onClick: (value?: T | null | undefined) => void,
    options?: Array<ButtonOption<T>>,
};

export type ButtonOption<T> = {
    icon?: string,
    label: string,
    value: T,
};

export type ItemProps<T, U> = {
    allowRemoveWhileDisabled: boolean,
    children: ReactNode,
    disabled: boolean,
    editIcon: string,
    id: T,
    index: number,
    onClick?: (id: T, value?: U | null | undefined) => void,
    onEdit?: (id: T) => void,
    onRemove?: (id: T) => void,
    sortable: boolean,
    value?: U,
};
