import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import Checkbox from '../Checkbox';
import optionStyles from './option.scss';
import type {OptionSelectedVisualization} from './types';
import type {ReactElement, ReactNode} from 'react';

type Props<T> = {
    anchorWidth: number,
    buttonRef?: (buttonRef?: HTMLButtonElement | null | undefined) => void,
    children?: ReactNode,
    disabled: boolean,
    onClick?: (value: T) => void,
    optionRef?: (optionNode: HTMLLIElement, selected: boolean) => void,
    requestFocus?: () => void,
    selected: boolean,
    selectedVisualization: OptionSelectedVisualization,
    value?: T,
};

const ANCHOR_WIDTH_DIFFERENCE = 10;

interface OptionSelf<T = any> {
    handleButtonClick: () => void,
    handleButtonKeyDown: (event: React.KeyboardEvent) => void,
    handleMouseMove: () => void,
    props: Props<T>,
    renderSelectedVisualization: () => ReactElement | null,
    setButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    setItemRef: (ref?: HTMLLIElement | null | undefined) => void,
    triggerButton: () => void,
}

const methods: ThisType<OptionSelf<any>> & Record<string, any> = {
    renderSelectedVisualization() {
        if (this.props.selectedVisualization === 'icon') {
            return this.props.selected ? <Icon className={optionStyles.icon} name="su-check" /> : null;
        }

        return (
            <Checkbox
                checked={this.props.selected}
                className={optionStyles.input}
                onChange={this.handleButtonClick}
                tabIndex={-1}
            />
        );
    },
};

export default extendableGeneric(function Option<T>({
    anchorWidth,
    selected,
    children,
    disabled,
    selectedVisualization,
}: Props<T>, ...[self]: Array<OptionSelf<T>>) {
    const optionClass = classNames(
        optionStyles.option,
        optionStyles[selectedVisualization],
        {
            [optionStyles.selected]: selected,
        }
    );

    return (
        <li onMouseMove={self.handleMouseMove} ref={self.setItemRef}>
            <button
                className={optionClass}
                disabled={disabled}
                onClick={self.handleButtonClick}
                onKeyDown={self.handleButtonKeyDown}
                ref={self.setButtonRef}
                style={{minWidth: anchorWidth + ANCHOR_WIDTH_DIFFERENCE}}
                type="button"
            >
                {self.renderSelectedVisualization()}
                {children}
            </button>
        </li>
    );
}, {
    defaultProps: {
        anchorWidth: 0,
        disabled: false,
        selected: false,
        selectedVisualization: 'icon',
    },
    methods,
    setup(self: OptionSelf<any>) {
        self.triggerButton = () => {
            if (self.props.onClick) {
                self.props.onClick(self.props.value);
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

        self.setItemRef = (ref?: HTMLLIElement | null | undefined) => {
            const {
                optionRef,
                selected,
            } = self.props;

            if (optionRef && ref) {
                optionRef(ref, selected);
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
