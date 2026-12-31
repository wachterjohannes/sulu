import React from 'react';
import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import ArrowMenu from '../ArrowMenu';
import Icon from '../Icon';
import buttonStyles from './button.scss';
import type {Button as ButtonConfig} from './types';

type Props<T> = Omit<ButtonConfig<T>, 'location'> & {
    location: 'left' | 'right',
};

interface ButtonSelf<T extends string | number = any> {
    handleClick: () => void,
    handleClose: () => void,
    handleOptionClick: (option?: T | null | undefined) => void,
    open: boolean,
    props: Props<T>,
}

const Button = extendableGeneric(function Button<T extends string | number>({
    disabled,
    icon,
    location,
    options,
}: Props<T>, ...[self]: Array<ButtonSelf<T>>) {
    const buttonClass = classNames(
        buttonStyles.button,
        buttonStyles[location],
        {
            [buttonStyles.hasOptions]: options,
        }
    );

    const button = (
        <button
            className={buttonClass}
            disabled={disabled}
            onClick={self.handleClick}
            type="button"
        >
            {icon && <Icon className={buttonStyles.icon} name={icon} />}
            {options && <Icon name="su-angle-down" />}
        </button>
    );

    if (!options) {
        return button;
    }

    return (
        <ArrowMenu anchorElement={button} onClose={self.handleClose} open={self.open}>
            <ArrowMenu.Section>
                {options.map((option) => (
                    <ArrowMenu.Action
                        icon={option.icon}
                        key={option.value}
                        onClick={self.handleOptionClick}
                        value={option.value}
                    >
                        {option.label}
                    </ArrowMenu.Action>
                ))}
            </ArrowMenu.Section>
        </ArrowMenu>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self: ButtonSelf<any>) {
        self.open = false;

        self.handleOptionClick = (option) => {
            const {onClick} = self.props;

            onClick(option);
        };

        self.handleClick = action(() => {
            const {onClick, options} = self.props;

            if (options) {
                self.open = true;
                return;
            }

            onClick();
        });

        self.handleClose = action(() => {
            self.open = false;
        });
    },
});

decorate(Button, {
    open: observable,
});

export default Button;
