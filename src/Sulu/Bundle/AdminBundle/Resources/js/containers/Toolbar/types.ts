import type {ReactNode} from 'react';
import type {IObservableValue} from 'mobx';
import type {Button, Dropdown, Select, Toggler} from '../../components/Toolbar/types';

export type {Button, Dropdown, Select, Toggler};

export type ButtonItemConfig = Omit<Button, 'type'> & {
    type: 'button',
};

export type DropdownItemConfig = Omit<Dropdown, 'type'> & {
    type: 'dropdown',
};

export type SelectItemConfig<T extends string | number | null | undefined> = Omit<Select<T>, 'type'> & {
    type: 'select',
};

export type TogglerItemConfig = Omit<Toggler, 'type'> & {
    type: 'toggler',
};
export type ToolbarItemConfig<T extends string | number | null | undefined> =
    | ButtonItemConfig
    | DropdownItemConfig
    | SelectItemConfig<T>
    | TogglerItemConfig;

export type ToolbarProps = {
    behaviour?: 'overlay',
    navigationOpen?: boolean,
    onNavigationButtonClick?: () => void,
    storeKey?: string,
};

export type ToolbarConfig = {
    backButton?: Button,
    disableAll?: boolean,
    errors?: Array<ToolbarErrorType>,
    icons?: Array<ReactNode>, // TODO would be better to be typed as Array<React.ComponentType>
    items?: Array<ToolbarItemConfig<any>>,
    locale?: Select<string>,
    onWarningCloseClick?: () => void,
    showSuccess?: IObservableValue<boolean>,
    warnings?: Array<ToolbarErrorType>,
};

export type ToolbarErrorType = string | {
    actions?: Array<{
        label: string,
        onClick: () => void,
    }>,
    message: string,
    title?: string,
};
