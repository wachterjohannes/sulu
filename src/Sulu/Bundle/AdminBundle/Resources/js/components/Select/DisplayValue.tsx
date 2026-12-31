import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import CroppedText from '../CroppedText';
import Icon from '../Icon';
import displayValueStyles from './displayValue.scss';
import type {ReactNode} from 'react';
import type {Skin} from './types';

type Props = {
    children: ReactNode,
    disabled: boolean,
    displayValueRef?: (button: HTMLButtonElement) => void,
    icon?: string,
    onClick: () => void,
    skin: Skin,
};

interface DisplayValueSelf {
    button: HTMLButtonElement,
    handleClick: (event: React.SyntheticEvent<HTMLButtonElement>) => void,
    props: Props,
    setButtonRef: (button?: HTMLButtonElement | null | undefined) => void,
}

export default extendable(function DisplayValue(
    {children, disabled, icon, skin}: Props,
    self: DisplayValueSelf
) {
    const displayValueClass = classNames(
        displayValueStyles.displayValue,
        displayValueStyles[skin],
        {
            [displayValueStyles.hasIcon]: !!icon,
        }
    );

    return (
        <button
            className={displayValueClass}
            disabled={disabled}
            onClick={!disabled ? self.handleClick : undefined}
            ref={self.setButtonRef}
            type="button"
        >
            {!!icon &&
                <Icon className={displayValueStyles.frontIcon} name={icon} />
            }
            {typeof children === 'string' || typeof children === 'number'
                ? <CroppedText>{String(children)}</CroppedText>
                : children
            }
            <Icon className={displayValueStyles.toggle} name="su-angle-down" />
        </button>
    );
}, {
    defaultProps: {
        disabled: false,
        skin: 'default',
    },
    setup(self) {
        self.handleClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
            const {onClick} = self.props;

            event.preventDefault();
            onClick();
        };

        self.setButtonRef = (button?: HTMLButtonElement | null | undefined) => {
            const {displayValueRef} = self.props;
            if (displayValueRef && button) {
                displayValueRef(button);
            }
        };
    },
});
