import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Input from '../Input';
import Popover from '../Popover';
import SketchPicker from './SketchPicker';
import colorPickerStyles from './colorPicker.scss';

import './colorPickerGlobal.scss';

type Props = {
    disabled: boolean,
    id?: string,
    name?: string,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    placeholder?: string,
    valid: boolean,
    value: string | null | undefined,
};

const ColorPicker = extendable(function ColorPicker(props: Props, self) {
    const {
        disabled,
        id,
        name,
        placeholder,
        valid,
    } = props;

    const iconStyle = {
        color: self.isValidValue ? self.value : 'transparent',
    };

    return (
        <Fragment>
            <Input
                disabled={disabled}
                icon="su-square"
                iconClassName={colorPickerStyles.icon}
                iconStyle={iconStyle}
                id={id}
                inputContainerRef={self.setRef}
                name={name}
                onBlur={self.handleBlur}
                onChange={self.handleInputChange}
                onIconClick={!disabled ? self.handlePopoverOpen : undefined}
                placeholder={placeholder}
                valid={valid && !self.showError}
                value={self.value}
            />
            <Popover
                anchorElement={self.popoverAnchorElement}
                horizontalOffset={35}
                onClose={self.handlePopoverClose}
                open={self.popoverOpen}
                verticalOffset={-30}
            >
                {
                    (setPopoverElementRef, popoverStyle) => (
                        <div
                            ref={setPopoverElementRef}
                            style={popoverStyle}
                        >
                            <SketchPicker
                                color={self.value ? self.value : undefined}
                                onChangeComplete={self.handleChange}
                            />
                        </div>
                    )
                }
            </Popover>
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        valid: true,
    },
    setup(self) {
        self.showError = false;
        self.popoverOpen = false;

        self.handlePopoverOpen = action(() => {
            self.popoverOpen = true;
        });

        self.handlePopoverClose = action(() => {
            self.popoverOpen = false;
        });

        self.setRef = action((ref?: any | null | undefined) => {
            self.popoverAnchorElement = ref;
        });

        self.handleBlur = () => {
            if (self.isValidValue) {
                self.setShowError(false);
            } else {
                self.props.onChange(undefined);
                self.setShowError(true);
            }

            const {onBlur} = self.props;

            if (onBlur) {
                onBlur();
            }
        };

        self.handleChange = (value: Record<string, any>) => {
            const {onBlur, onChange} = self.props;

            self.setShowError(false);
            onChange(value && value instanceof Object && value.hasOwnProperty('hex') ? value.hex : undefined);

            if (onBlur) {
                onBlur();
            }
        };

        self.handleInputChange = (value?: string | null | undefined) => {
            self.setValue(value);

            if (!self.isValidValue) {
                self.props.onChange(undefined);

                return;
            }

            self.setShowError(false);
            self.props.onChange(self.value);
        };
    },
    methods: {
        setValue(value?: string | null | undefined) {
            this.value = value;
        },

        setShowError(showError: boolean) {
            this.showError = showError;
        },

        get isValidValue(): boolean {
            if (!this.value) {
                return true;
            }

            return /(^#[0-9A-F]{6}$)|(^#[0-9A-F]{3}$)/i.test(this.value);
        },

        componentDidMount() {
            this.setValue(this.props.value);
        },

        componentDidUpdate() {
            if (this.value && !this.props.value) {
                return;
            }

            this.setValue(this.props.value);
        },
    },
});

decorate(ColorPicker, {
    value: observable,
    showError: observable,
    popoverOpen: observable,
    popoverAnchorElement: observable,
    setValue: action,
    setShowError: action,
    isValidValue: computed,
});

export default ColorPicker;
