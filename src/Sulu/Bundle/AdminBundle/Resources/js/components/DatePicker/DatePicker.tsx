import React from 'react';
import {createPortal} from 'react-dom';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import {getDateLocaleData, getDayDifference, parseDate} from '../../utils/Date';
import Input from '../Input';
import Popover from '../Popover';
import Calendar from './Calendar';
import type {CalendarInputProps, CalendarValue} from './Calendar';
import type {CalendarDate} from './types';

import './calendar.scss';
import './datePicker.scss';

type Props = {
    className?: string,
    disabled: boolean,
    getMinDate?: (() => Date) | null | undefined,
    id?: string,
    inputRef?: (ref?: HTMLInputElement | null | undefined) => void,
    onChange: (value?: Date | null | undefined) => void,
    options: {
        dateFormat?: string | null | undefined | boolean,
        timeFormat?: string | null | undefined | boolean,
    },
    placeholder?: string,
    valid: boolean,
    value: Date | null | undefined,
};

// matches e.g. "11:59 P", which is already accepted, although the user is still typing "PM"
const INCOMPLETE_MERIDIEM_REGEX = /\d\s*[ap](\.m?)?$/i;

const isIncomplete = (value: unknown) => typeof value === 'string' && INCOMPLETE_MERIDIEM_REGEX.test(value);

const DatePicker = extendable(function DatePicker(props: Props, self) {
    const {className, disabled, placeholder, valid} = props;

    const dateFormat = self.getDateFormat();
    const timeFormat = self.getTimeFormat();

    const inputProps = {
        placeholder: placeholder ? placeholder : self.getFormat(),
        valid: valid && !self.showError,
        disabled,
        icon: dateFormat ? 'su-calendar' : 'su-clock',
    };

    return (
        <div className={className}>
            <div ref={self.setInputRef} />
            <Popover
                anchorElement={self.inputRef}
                backdrop={self.open}
                horizontalOffset={34}
                onClose={self.handleCloseOverlay}
                open={true}
                verticalOffset={-31}
            >
                {
                    (setPopoverRef, styles) => (
                        <div ref={setPopoverRef} style={styles}>
                            <Calendar
                                dateFormat={dateFormat}
                                inputProps={inputProps}
                                isValidDate={self.isValidDate}
                                onChange={self.handleDatepickerChange}
                                open={self.open}
                                renderInput={self.renderInput}
                                timeFormat={timeFormat}
                                value={self.value}
                            />
                        </div>
                    )
                }
            </Popover>
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
        options: {
            dateFormat: undefined,
            timeFormat: undefined,
        },
        valid: true,
    },
    setup(self) {
        self.inputChanged = false;
        self.open = false;
        self.showError = false;
        self.value = null;

        self.setInputRef = action((ref?: any | null | undefined) => {
            self.inputRef = ref;
        });

        self.setValue(self.props.value);

        self.handleChange = (date?: Date | null | undefined) => {
            self.inputChanged = false;
            self.props.onChange(date);

            self.setShowError((!!self.value && !date) || self.isBeforeMinDate(date));

            const currentValue = typeof self.value === 'string'
                ? parseDate(self.value, self.getFormat())
                : self.value;

            // changing the time keeps the overlay open
            if (!self.value !== !date || (date && (!currentValue || getDayDifference(currentValue, date) !== 0))) {
                self.setOpen(false);
            }
        };

        self.handleDatepickerChange = (date: CalendarDate | string) => {
            if (!date) {
                self.setValue(undefined);
                self.handleChange(undefined);
            } else if (typeof date === 'string') {
                self.setValue(date);
            } else {
                self.handleChange(date.isValid() ? date.toDate() : undefined);
            }
        };

        self.handleInputBlur = () => {
            if (self.inputChanged && typeof self.value === 'string') {
                const date = parseDate(self.value, self.getFormat());
                const incomplete = isIncomplete(self.value);

                self.handleChange(date);

                if (incomplete && date) {
                    // the value of the props does not change if the same time was entered again
                    self.setValue(date);
                }
            }
        };

        self.handleOpenOverlay = () => {
            self.setOpen(true);
        };

        self.handleCloseOverlay = () => {
            self.setOpen(false);
        };

        self.getInputChange = (props: CalendarInputProps) => {
            return (value: string | null | undefined, event: React.SyntheticEvent<HTMLInputElement>) => {
                self.inputChanged = true;
                self.setValue(value);

                if (isIncomplete(value)) {
                    // completing the value now would append the rest of the input to it, it is parsed on blur instead
                    return;
                }

                props.onChange(event);
            };
        };

        self.isBeforeMinDate = (date: Date | null | undefined): boolean => {
            const {getMinDate} = self.props;

            if (!date || !getMinDate) {
                return false;
            }

            if (!self.getTimeFormat()) {
                return getDayDifference(date, getMinDate()) < 0;
            }

            // the seconds are not entered, so the whole minute has to be before the minimum
            return new Date(date).setSeconds(59, 999) < getMinDate().getTime();
        };

        self.isValidDate = (currentDate: Date): boolean => {
            const {getMinDate} = self.props;

            return !getMinDate || getDayDifference(currentDate, getMinDate()) >= 0;
        };

        self.getDateFormat = (): string => {
            const dateFormat = self.props.options.dateFormat;

            if (dateFormat === true || (!dateFormat && (dateFormat !== false || !self.getTimeFormat()))) {
                return getDateLocaleData().formats.L;
            }

            return dateFormat || '';
        };

        self.getTimeFormat = (): string => {
            const timeFormat = self.props.options.timeFormat;

            if (timeFormat === true) {
                return getDateLocaleData().formats.LT;
            }

            return timeFormat || '';
        };

        self.getFormat = (): string => {
            return [
                self.getDateFormat(),
                self.getTimeFormat(),
            ].filter((format) => !!format).join(' ');
        };

        self.renderInput = (props: CalendarInputProps) => {
            const handleInputChange = self.getInputChange(props);
            const value = isIncomplete(self.value) ? self.value : props.value;

            if (!self.inputRef) {
                return null;
            }

            return createPortal(
                <Input
                    {...props}
                    id={self.props.id}
                    inputRef={self.props.inputRef}
                    onBlur={self.handleInputBlur}
                    onChange={handleInputChange}
                    onIconClick={!props.disabled ? self.handleOpenOverlay : undefined}
                    value={value}
                />,
                self.inputRef
            );
        };
    },
    methods: {
        setOpen(open: boolean) {
            this.open = open;
        },

        setValue(value?: CalendarValue) {
            this.value = value;
        },

        setShowError(showError: boolean) {
            this.showError = showError;
        },

        componentDidUpdate() {
            if (this.value && !this.props.value) {
                return;
            }

            this.setValue(this.props.value);
        },
    },
});

decorate(DatePicker, {
    open: observable,
    showError: observable,
    value: observable,
    inputRef: observable,
    setOpen: action,
    setValue: action,
    setShowError: action,
});

export default DatePicker;
