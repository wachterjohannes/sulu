import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import ArrowMenu from '../ArrowMenu';
import Icon from '../Icon';
import buttonStyles from './button.scss';
import type {Button as ButtonConfig} from './types';

type Props<T extends string | number> = ButtonConfig<T> & {
    location: 'left' | 'right',
};

interface ButtonSelf {
    handleClick: () => void,
    handleClose: () => void,
    handleOptionClick: (option?: any) => void,
    open: boolean,
}

const Button = extendableGeneric(function Button<T extends string | number>({
    disabled,
    icon,
    label,
    location,
    options,
}: Props<T>, ...[self]: Array<ButtonSelf>) {
    const buttonClass = classNames(
        buttonStyles.button,
        buttonStyles[location],
        {
            [buttonStyles.hasLabel]: label,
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
            {label && <span className={buttonStyles.label}>{label}</span>}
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
    setup(self) {
        self.handleOptionClick = (option: any) => self.props.onClick(option);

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
    methods: {
        open: false,
    },
});

decorate(Button, {
    open: observable,
});

export default Button;
