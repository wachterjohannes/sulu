import React from 'react';
import actionStyles from './action.scss';


type Props<T> = {
    afterAction?: () => void,
    buttonRef?: (buttonRef?: HTMLButtonElement | null | undefined) => void,
    children: string,
    onClick: (value?: T | null | undefined) => void,
    requestFocus?: () => void,
    value?: T,
};

export default class Action<T> extends React.PureComponent<Props<T>> {
    triggerButton = () => {
        const {
            onClick,
            afterAction,
            value,
        } = this.props;

        onClick(value);

        if (afterAction) {
            afterAction();
        }
    };

    handleButtonClick = () => {
        this.triggerButton();
    };

    handleButtonKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            this.triggerButton();
        }
    };

    setButtonRef = (ref?: HTMLButtonElement | null | undefined) => {
        const {buttonRef} = this.props;

        if (buttonRef) {
            buttonRef(ref);
        }
    };

    handleMouseMove = () => {
        if (this.props.requestFocus) {
            this.props.requestFocus();
        }
    };

    render() {
        return (
            <li onMouseMove={this.handleMouseMove}>
                <button
                    className={actionStyles.action}
                    onClick={this.handleButtonClick}
                    onKeyDown={this.handleButtonKeyDown}
                    ref={this.setButtonRef}
                    type="button"
                >
                    {this.props.children}
                </button>
            </li>
        );
    }
}
