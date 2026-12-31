import ItemsComponent from './Items';
import IconsComponent from './Icons';
import ButtonComponent from './Button';
import DropdownComponent from './Dropdown';
import PopoverComponent from './Popover';
import SelectComponent from './Select';
import TogglerComponent from './Toggler';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

export type Item =
    ReactElement<ComponentProps<typeof ButtonComponent>>
    | ReactElement<ComponentProps<typeof DropdownComponent>>
    | ReactElement<ComponentProps<typeof PopoverComponent>>
    | ReactElement<ComponentProps<typeof SelectComponent>>
    | ReactElement<ComponentProps<typeof TogglerComponent>>;
export type Group = ReactElement<ComponentProps<typeof ItemsComponent>>
    | ReactElement<ComponentProps<typeof IconsComponent>>;

export type Skin = 'light' | 'dark';

export type Button = {
    active?: boolean,
    buttonRef?: (ref: HTMLButtonElement) => void,
    children?: ReactNode,
    disabled?: boolean,
    hasOptions?: boolean,
    icon?: string,
    label?: string | number,
    loading?: boolean,
    onClick: () => Promise<any> | null | undefined | void,
    primary?: boolean,
    showText?: boolean,
    size?: string,
    skin?: Skin,
    success?: boolean,
};

export type Popover = {
    children: (onClose: () => void) => ReactNode,
    className?: string,
    disabled?: boolean,
    icon?: string,
    label?: string | number,
    loading?: boolean,
    showText?: boolean,
    size?: string,
    skin?: Skin,
};

export type Toggler = {
    disabled?: boolean,
    label: string,
    loading?: boolean,
    onClick: () => void,
    skin?: Skin,
    value: boolean,
};

export type DropdownOption = {
    disabled?: boolean,
    label: string | number,
    onClick?: () => unknown,
    skin?: Skin,
};

export type SelectOption<T extends string | null | undefined | number> = {
    disabled?: boolean,
    label: string | number,
    skin?: Skin,
    value: T,
};

export type Dropdown = {
    disabled?: boolean,
    icon?: string,
    label?: string | number,
    loading?: boolean,
    options: Array<DropdownOption>,
    showText?: boolean,
    size?: string,
    skin?: Skin,
};

export type Select<T extends string | null | undefined | number> = {
    className?: string,
    disabled?: boolean,
    icon?: string,
    label?: string | number,
    loading?: boolean,
    onChange: (optionValue: T) => void,
    options: Array<SelectOption<T>>,
    showText?: boolean,
    size?: string,
    skin?: Skin,
    value: T,
};
