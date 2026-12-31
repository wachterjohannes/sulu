import {action, toJS} from 'mobx';
import React, {Fragment} from 'react';
import {extendable} from '../../compat/extendable';
import ToolbarComponent from '../../components/Toolbar';
import Snackbar from '../../components/Snackbar';
import ToolbarStore from './stores/ToolbarStore';
import toolbarStorePool, {DEFAULT_STORE_KEY} from './stores/toolbarStorePool';
import toolbarStyles from './toolbar.scss';
import type {Button, ToolbarItemConfig, ToolbarProps} from './types';

const LOCALE_SELECT_SIZE = 'small';

const SUCCESS_ICON = 'su-check';

const ToolbarItemTypes = {
    Button: 'button',
    Dropdown: 'dropdown',
    Select: 'select',
    Toggler: 'toggler',
} as const;

function getItemComponentByType(itemConfig: ToolbarItemConfig<any>, key: number) {
    switch (itemConfig.type) {
        case ToolbarItemTypes.Select:
            const {type: selectType, ...selectConfig} = itemConfig;
            return <ToolbarComponent.Select {...selectConfig} key={key} />;
        case ToolbarItemTypes.Dropdown:
            const {type: dropdownType, ...dropdownConfig} = itemConfig;
            return <ToolbarComponent.Dropdown {...dropdownConfig} key={key} />;
        case ToolbarItemTypes.Toggler:
            const {type: togglerType, ...togglerConfig} = itemConfig;
            return <ToolbarComponent.Toggler {...togglerConfig} key={key} />;
        default:
            const {type: buttonType, ...buttonConfig} = itemConfig;
            return <ToolbarComponent.Button {...buttonConfig} key={key} />;
    }
}

type Self = {
    backButtonConfig: Button | undefined,
    disableAllButtons: boolean,
    handleErrorSnackbarCloseClick: () => void,
    itemsConfig: Array<ToolbarItemConfig<any>>,
    props: ToolbarProps,
    setStore: (storeKey?: string) => void,
    toolbarStore: ToolbarStore,
};

export default extendable(function Toolbar(props: ToolbarProps, self: Self) {
    const {onNavigationButtonClick, navigationOpen} = props;
    const {errors, showSuccess, warnings} = self.toolbarStore;
    const lastError = errors[errors.length - 1];
    const lastWarning = warnings[warnings.length - 1];

    const iconsConfig = self.toolbarStore.getIconsConfig();
    const itemsConfig = self.toolbarStore.getItemsConfig();
    const localeConfig = self.toolbarStore.getLocaleConfig();

    return (
        <Fragment>
            <Snackbar
                actions={typeof lastError === 'object' ? lastError.actions : undefined}
                message={typeof lastError === 'object' ? lastError.message : lastError}
                onCloseClick={self.handleErrorSnackbarCloseClick}
                title={typeof lastError === 'object' ? lastError.title : undefined}
                type="error"
                visible={errors.length > 0}
            />
            <Snackbar
                actions={typeof lastWarning === 'object' ? lastWarning.actions : undefined}
                message={typeof lastWarning === 'object' ? lastWarning.message : lastWarning}
                onCloseClick={self.toolbarStore.config?.onWarningCloseClick}
                title={typeof lastWarning === 'object' ? lastWarning.title : undefined}
                type="warning"
                visible={warnings.length > 0}
            />
            <ToolbarComponent>
                <ToolbarComponent.Controls grow={true}>
                    {!!onNavigationButtonClick &&
                        <ToolbarComponent.Button
                            disabled={!onNavigationButtonClick}
                            icon={showSuccess
                                ? SUCCESS_ICON
                                : navigationOpen
                                    ? 'su-times'
                                    : 'su-bars'
                            }
                            onClick={onNavigationButtonClick}
                            primary={true}
                            success={showSuccess}
                        />
                    }
                    {!!self.backButtonConfig &&
                        <ToolbarComponent.Button
                            {...self.backButtonConfig}
                            icon={!onNavigationButtonClick && showSuccess ? SUCCESS_ICON : 'su-angle-left'}
                            success={!onNavigationButtonClick && showSuccess}
                        />
                    }
                    {itemsConfig.length > 0 &&
                        <ToolbarComponent.Items>
                            {self.itemsConfig.map((itemConfig, index) => getItemComponentByType(itemConfig, index))}
                        </ToolbarComponent.Items>
                    }
                </ToolbarComponent.Controls>
                <ToolbarComponent.Controls>
                    {iconsConfig.length > 0 &&
                        <ToolbarComponent.Icons>
                            {iconsConfig.map((icon) => {
                                // TODO this creates a deep copy and has a performance impact.
                                // Would be better to return functional components in withToolbar.
                                return toJS(icon);
                            })}
                        </ToolbarComponent.Icons>
                    }
                    {!!localeConfig &&
                        <ToolbarComponent.Select
                            className={toolbarStyles.locale}
                            size={LOCALE_SELECT_SIZE}
                            {...localeConfig}
                        />
                    }
                </ToolbarComponent.Controls>
            </ToolbarComponent>
        </Fragment>
    );
}, {
    defaultProps: {
        navigationOpen: false,
    },
    methods: {
        componentDidUpdate(prevProps: ToolbarProps) {
            const {storeKey} = this.props;

            if (prevProps.storeKey !== storeKey) {
                this.setStore(storeKey);
            }
        },

        get disableAllButtons(): boolean {
            const loadingItems = this.toolbarStore.getItemsConfig().filter((item) => item.loading);
            return this.toolbarStore.disableAll || loadingItems.length > 0;
        },

        get backButtonConfig(): Button | undefined {
            const backButtonConfig = this.toolbarStore.getBackButtonConfig();

            if (!backButtonConfig) {
                return undefined;
            }

            if (this.disableAllButtons) {
                backButtonConfig.disabled = true;
            }

            return backButtonConfig;
        },

        get itemsConfig(): Array<ToolbarItemConfig<any>> {
            const itemsConfig = this.toolbarStore.getItemsConfig();

            if (this.disableAllButtons) {
                itemsConfig.forEach((item) => {
                    item.disabled = true;
                });
            }

            return itemsConfig;
        },
    },
    setup(self) {
        self.setStore = (storeKey: string = DEFAULT_STORE_KEY) => {
            if (toolbarStorePool.hasStore(storeKey)) {
                self.toolbarStore = toolbarStorePool.getStore(storeKey);
            } else {
                self.toolbarStore = toolbarStorePool.createStore(storeKey);
            }
        };

        self.handleErrorSnackbarCloseClick = action(() => {
            self.toolbarStore.errors.pop();
        });

        self.setStore(self.props.storeKey);
    },
});
