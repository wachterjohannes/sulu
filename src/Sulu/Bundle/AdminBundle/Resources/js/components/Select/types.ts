import type {ReactElement, ReactNode} from 'react';

export type SelectProps<T> = {
    children: SelectChildren<T>,
    disabled: boolean,
    icon?: string,
    skin: Skin,
};

export type Skin = 'default' | 'flat' | 'dark';

export type OptionSelectedVisualization = 'icon' | 'checkbox';

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- keeps the type parameter for extensions
export type SelectChild<T> = ReactElement<any>
    | ReactElement<any>
    | ReactElement<any>
    | false;
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- keeps the type parameter for extensions
export type SelectChildren<T> = ReactNode;
