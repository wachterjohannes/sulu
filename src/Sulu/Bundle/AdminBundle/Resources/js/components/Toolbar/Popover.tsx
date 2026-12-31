import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import PopoverComponent from '../Popover';
import Button from './Button';
import popoverStyles from './popover.scss';
import type {Popover as PopoverProps} from './types';

interface PopoverSelf {
    buttonRef: HTMLButtonElement | null | undefined,
    close: () => void,
    handleButtonClick: () => void,
    handlePopoverClose: () => void,
    open: boolean,
    props: PopoverProps,
    setButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    toggle: () => void,
}

const Popover = extendable(function Popover({
    children,
    className,
    icon,
    size,
    skin,
    label,
    disabled,
    loading,
    showText,
}: PopoverProps, self: PopoverSelf) {
    const popoverClass = classNames(
        className,
        popoverStyles.popover,
        size && popoverStyles[size]
    );

    return (
        <div className={popoverClass}>
            <Button
                active={self.open}
                buttonRef={self.setButtonRef}
                disabled={disabled}
                hasOptions={true}
                icon={icon}
                label={showText ? label : undefined}
                loading={loading}
                onClick={self.handleButtonClick}
                size={size}
                skin={skin}
            />
            <PopoverComponent
                anchorElement={self.buttonRef}
                onClose={self.handlePopoverClose}
                open={self.open}
            >
                {
                    (setPopoverElementRef, popoverStyle) => (
                        <div className={skin && popoverStyles[skin]} ref={setPopoverElementRef} style={popoverStyle}>
                            <div className={popoverStyles.contentContainer}>
                                {children(self.close)}
                            </div>
                        </div>
                    )
                }
            </PopoverComponent>
        </div>
    );
}, {
    defaultProps: {
        showText: true,
    },
    methods: {
        componentDidUpdate() {
            const {disabled} = this.props;

            if (disabled) {
                this.close();
            }
        },
    },
    setup(self) {
        self.open = false;

        self.setButtonRef = action((ref?: HTMLButtonElement | null | undefined) => {
            if (ref) {
                self.buttonRef = ref;
            }
        });

        self.close = action(() => {
            self.open = false;
        });

        self.toggle = action(() => {
            self.open = !self.open;
        });

        self.handleButtonClick = () => {
            self.toggle();
        };

        self.handlePopoverClose = () => {
            self.close();
        };
    },
});

decorate(Popover, {
    open: observable,
    buttonRef: observable,
});

export default Popover;
