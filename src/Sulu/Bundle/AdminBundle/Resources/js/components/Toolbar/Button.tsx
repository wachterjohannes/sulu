import classNames from 'classnames';
import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Loader from '../Loader';
import buttonStyles from './button.scss';
import type {Button as ButtonProps} from './types';

const LOADER_SIZE = 20;
const ICON_ANGLE_DOWN = 'su-angle-down';

interface ButtonSelf {
    handleOnClick: () => void,
    props: ButtonProps,
    setButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
}

export default extendable(function Button({
    active,
    disabled,
    label,
    loading,
    hasOptions,
    icon,
    primary,
    size,
    showText,
    skin,
    success,
}: ButtonProps, self: ButtonSelf) {
    const buttonClass = classNames(
        buttonStyles.button,
        {
            [buttonStyles.active]: active,
        },
        size && buttonStyles[size],
        skin && buttonStyles[skin],
        {
            [buttonStyles.primary]: primary,
            [buttonStyles.success]: success,
        }
    );
    const buttonContent = self.props.children || label;

    return (
        <button
            className={buttonClass}
            disabled={disabled}
            onClick={self.handleOnClick}
            ref={self.setButtonRef}
            type="button"
        >
            {loading &&
                <Loader className={buttonStyles.loader} size={LOADER_SIZE} />
            }
            {icon &&
                <Icon className={buttonStyles.icon} name={icon} />
            }
            {(buttonContent && showText) &&
                <span className={buttonStyles.label}>{buttonContent}</span>
            }
            {hasOptions &&
                <Icon className={buttonStyles.dropdownIcon} name={ICON_ANGLE_DOWN} />
            }
        </button>
    );
}, {
    defaultProps: {
        active: false,
        disabled: false,
        hasOptions: false,
        primary: false,
        showText: true,
        success: false,
    },
    setup(self) {
        self.handleOnClick = () => {
            self.props.onClick();
        };

        self.setButtonRef = (ref?: HTMLButtonElement | null | undefined) => {
            const {buttonRef} = self.props;
            if (buttonRef && ref) {
                buttonRef(ref);
            }
        };
    },
});
