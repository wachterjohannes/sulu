import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {translate} from 'sulu-admin-bundle/utils';
import {Icon, ArrowMenu} from 'sulu-admin-bundle/components';
import webspaceSelectStyles from './webspaceSelect.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    onChange: (value: string) => void,
    value: string,
};

interface WebspaceSelectSelf {
    open: boolean,
    openMenu: () => void,
    closeMenu: () => void,
    handleButtonClick: () => void,
    handleMenuClose: () => void,
    handleChange: (value: string) => void,
    get displayValue(): string,
    renderButton(): ReactNode,
}

const WebspaceSelect = extendable(function WebspaceSelect(props: Props, self: WebspaceSelectSelf) {
    const {
        value,
        children,
    } = props;

    return (
        <ArrowMenu anchorElement={self.renderButton()} onClose={self.handleMenuClose} open={self.open}>
            <ArrowMenu.SingleItemSection
                icon="su-webspace"
                onChange={self.handleChange}
                title={translate('sulu_page.webspaces')}
                value={value}
            >
                {children}
            </ArrowMenu.SingleItemSection>
        </ArrowMenu>
    );
}, {
    setup(self) {
        self.openMenu = action(() => {
            self.open = true;
        });

        self.closeMenu = action(() => {
            self.open = false;
        });

        self.handleButtonClick = self.openMenu;

        self.handleMenuClose = self.closeMenu;

        self.handleChange = (value: string) => {
            self.closeMenu();
            self.props.onChange(value);
        };
    },
    methods: {
        open: false,

        get displayValue(): string {
            const {children, value} = this.props;
            let displayValue = '';

            React.Children.forEach(children, (child?: any) => {
                if (value === child.props.value) {
                    displayValue = child.props.children;
                }
            });

            return displayValue;
        },

        renderButton() {
            return (
                <div className={webspaceSelectStyles.webspaceSelect}>
                    <button
                        className={webspaceSelectStyles.button}
                        onClick={this.handleButtonClick}
                        type="button"
                    >
                        <Icon className={webspaceSelectStyles.buttonIcon} name="su-webspace" />
                        <span className={webspaceSelectStyles.buttonValue}>{this.displayValue}</span>
                        <Icon className={webspaceSelectStyles.buttonIcon} name="su-angle-down" />
                    </button>
                </div>
            );
        },
    },
    statics: {
        Item: ArrowMenu.Item,
    },
});

decorate(WebspaceSelect, {
    open: observable,
});

export default WebspaceSelect;
