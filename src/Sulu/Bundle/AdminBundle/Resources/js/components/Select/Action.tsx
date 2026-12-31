import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import actionStyles from './action.scss';


type Props<T> = {
    afterAction?: () => void,
    buttonRef?: (buttonRef?: HTMLButtonElement | null | undefined) => void,
    children: string,
    onClick: (value?: T | null | undefined) => void,
    requestFocus?: () => void,
    value?: T,
};

interface ActionSelf<T = any> {
    handleButtonClick: () => void,
    handleButtonKeyDown: (event: React.KeyboardEvent) => void,
    handleMouseMove: () => void,
    props: Props<T>,
    setButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    triggerButton: () => void,
}

export default extendableGeneric(function Action<T>(props: Props<T>, ...[self]: Array<ActionSelf<T>>) {
    return (
        <li onMouseMove={self.handleMouseMove}>
            <button
                className={actionStyles.action}
                onClick={self.handleButtonClick}
                onKeyDown={self.handleButtonKeyDown}
                ref={self.setButtonRef}
                type="button"
            >
                {self.props.children}
            </button>
        </li>
    );
}, {
    setup(self: ActionSelf<any>) {
        self.triggerButton = () => {
            const {
                onClick,
                afterAction,
                value,
            } = self.props;

            onClick(value);

            if (afterAction) {
                afterAction();
            }
        };

        self.handleButtonClick = () => {
            self.triggerButton();
        };

        self.handleButtonKeyDown = (event: React.KeyboardEvent) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                event.stopPropagation();
                self.triggerButton();
            }
        };

        self.setButtonRef = (ref?: HTMLButtonElement | null | undefined) => {
            const {buttonRef} = self.props;

            if (buttonRef) {
                buttonRef(ref);
            }
        };

        self.handleMouseMove = () => {
            if (self.props.requestFocus) {
                self.props.requestFocus();
            }
        };
    },
});
