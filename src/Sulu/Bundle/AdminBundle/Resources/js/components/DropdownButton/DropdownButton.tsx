import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import ArrowMenu from '../ArrowMenu';
import Button from '../Button';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
    icon?: string,
    label?: string,
    skin: 'primary' | 'secondary' | 'link' | 'icon',
};

const DropdownButton = extendable(function DropdownButton(props: Props, self) {
    const {children, className, icon, label, skin} = props;

    const button = (
        <Button
            className={className}
            icon={icon}
            onClick={self.handleButtonClick}
            showDropdownIcon={true}
            skin={skin}
        >
            {label}
        </Button>
    );

    return (
        <ArrowMenu anchorElement={button} onClose={self.handleArrowMenuClose} open={self.open} refProp="buttonRef">
            <ArrowMenu.Section>
                {children}
            </ArrowMenu.Section>
        </ArrowMenu>
    );
}, {
    defaultProps: {
        skin: 'secondary',
    },
    setup(self) {
        self.open = false;

        self.handleButtonClick = action(() => {
            self.open = true;
        });

        self.handleArrowMenuClose = action(() => {
            self.open = false;
        });
    },
    statics: {
        Item: ArrowMenu.Action,
    },
});

decorate(DropdownButton, {
    open: observable,
});

export default DropdownButton;
