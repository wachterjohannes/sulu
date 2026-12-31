import React, {Fragment} from 'react';
import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import ArrowMenu from '../ArrowMenu';
import toolbarStyles from './toolbar.scss';
import toolbarDropdownStyles from './toolbarDropdown.scss';
import type {ToolbarDropdown as ToolbarDropdownProps} from './types';

const ToolbarDropdown = extendable(function ToolbarDropdown(props: ToolbarDropdownProps, self) {
    return (
        <Fragment>
            <ArrowMenu anchorElement={self.renderButton()} onClose={self.handleMenuClose} open={self.open}>
                <ArrowMenu.Section>
                    {
                        props.options.map(({disabled, label, onClick}, index) => (
                            <ArrowMenu.Action disabled={disabled} key={index} onClick={onClick}>
                                {label}
                            </ArrowMenu.Action>
                        ))
                    }
                </ArrowMenu.Section>
            </ArrowMenu>
        </Fragment>
    );
}, {
    defaultProps: {
        skin: 'primary',
    },
    setup(self) {
        self.open = false;

        self.handleClick = action(() => {
            self.open = true;
        });

        self.handleMenuClose = action(() => {
            self.open = false;
        });
    },
    methods: {
        renderButton() {
            const {icon, skin} = this.props;
            const className = classNames(
                toolbarStyles.item,
                toolbarStyles[skin]
            );
            return (
                <button className={className} onClick={this.handleClick} type="button">
                    <Icon name={icon} />
                    <Icon className={toolbarDropdownStyles.buttonArrowIcon} name="su-angle-down" />
                </button>
            );
        },
    },
});

decorate(ToolbarDropdown, {
    open: observable,
});

export default ToolbarDropdown;
