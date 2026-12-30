import React from 'react';
import classNames from 'classnames';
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

export default class DisplayValue extends React.PureComponent<Props> {
    static defaultProps = {
        disabled: false,
        skin: 'default',
    };

    button: HTMLButtonElement;

    handleClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
        const {onClick} = this.props;

        event.preventDefault();
        onClick();
    };

    setButtonRef = (button?: HTMLButtonElement | null | undefined) => {
        const {displayValueRef} = this.props;
        if (displayValueRef && button) {
            displayValueRef(button);
        }
    };

    render() {
        const {children, disabled, icon, skin} = this.props;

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
                onClick={!disabled ? this.handleClick : undefined}
                ref={this.setButtonRef}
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
    }
}
