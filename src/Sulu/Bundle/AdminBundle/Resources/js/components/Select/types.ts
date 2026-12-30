import Select from './Select';
import Action from './Action';
import Option from './Option';
import type {ReactElement, ReactNode} from 'react';

export type SelectProps<T> = {
    children: SelectChildren<T>,
    disabled: boolean,
    icon?: string,
    skin: Skin,
}

export type Skin = 'default' | 'flat' | 'dark';

export type OptionSelectedVisualization = 'icon' | 'checkbox';

export type SelectChild<T> = ReactElement<any>
    | ReactElement<any>
    | ReactElement<any>
    | false;
export type SelectChildren<T> = ReactNode;
