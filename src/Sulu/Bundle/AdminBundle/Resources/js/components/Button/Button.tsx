import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import Loader from '../Loader';
import buttonStyles from './button.scss';
import type {ReactNode} from 'react';
import type {ButtonSkin} from './types';

const LOADER_SIZE = 25;

type Props<T> = {
    active: boolean,
    activeClassName?: string,
    buttonRef?: (ref?: HTMLButtonElement | null | undefined) => void,
    children?: ReactNode,
    className?: string,
    disabled: boolean,
    icon?: string,
    iconClassName?: string,
    loading: boolean,
    onClick?: ((value: T) => void) | null | undefined,
    showDropdownIcon: boolean,
    size: 'small' | 'large',
    skin: ButtonSkin,
    type: 'button' | 'submit' | 'reset',
    value: T,
};

export default extendableGeneric(function Button<T>(props: Props<T>, ...[self]: Array<any>) {
    const {
        active,
        activeClassName,
        buttonRef,
        children,
        className,
        disabled,
        icon,
        iconClassName,
        loading,
        onClick,
        showDropdownIcon,
        skin,
        type,
    } = props;

    const buttonClass = classNames(
        buttonStyles.button,
        buttonStyles[skin],
        {
            [buttonStyles.loading]: loading,
            [buttonStyles.active]: active,
            [buttonStyles.hasText]: !!children,
            [activeClassName || '']: active && activeClassName,
        },
        className
    );
    const iconClass = classNames(
        buttonStyles.buttonIcon,
        iconClassName
    );

    return (
        <button
            className={buttonClass}
            disabled={loading || disabled}
            onClick={onClick ? self.handleClick : undefined}
            ref={buttonRef}
            /* eslint-disable-next-line react/button-has-type */
            type={type}
        >
            {icon &&
                <Icon className={iconClass} name={icon} />
            }
            {children &&
                <span className={buttonStyles.buttonText}>{children}</span>
            }
            {showDropdownIcon &&
                <Icon className={buttonStyles.dropdownIcon} name="su-angle-down" />
            }
            {loading &&
                <div className={buttonStyles.loader}>
                    <Loader size={LOADER_SIZE} />
                </div>
            }
        </button>
    );
}, {
    defaultProps: {
        active: false,
        disabled: false,
        loading: false,
        showDropdownIcon: false,
        size: 'large',
        skin: 'secondary',
        type: 'button',
        value: undefined,
    },
    setup(self) {
        self.handleClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
            event.preventDefault();
            const onClick = self.props.onClick;

            if (onClick) {
                onClick(self.props.value);
            }
        };
    },
});
