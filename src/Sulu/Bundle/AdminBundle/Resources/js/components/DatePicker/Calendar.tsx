/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React, {useLayoutEffect, useRef, useState} from 'react';
import {formatDate, getDateLocaleData, parseDate} from '../../utils/Date';
import DaysView from './DaysView';
import MonthsView from './MonthsView';
import TimeView from './TimeView';
import YearsView from './YearsView';
import {addMonths, createCalendarDate, createDate} from './utils';
import type {CalendarDate, TimeUnit} from './types';
import type {MouseEvent, ReactNode, SyntheticEvent} from 'react';

export type View = 'days' | 'months' | 'time' | 'years';

export type CalendarValue = Date | string | null | undefined;

type InputProps = {
    disabled: boolean,
    icon: string,
    placeholder: string,
    valid: boolean,
};

export type CalendarInputProps = InputProps & {
    onChange: (event: SyntheticEvent<HTMLInputElement>) => void,
    value: string,
};

type Props = {
    dateFormat: string,
    inputProps: InputProps,
    isValidDate: (date: Date) => boolean,
    onChange: (value: CalendarDate | string) => void,
    open: boolean,
    renderInput: (props: CalendarInputProps) => ReactNode,
    timeFormat: string,
    value: CalendarValue,
};

const NEXT_VIEWS: {[key in View]?: View} = {days: 'time', months: 'days', years: 'months'};

/** The view in which the user selects the most detailed part of the date. */
const getLastDateView = (dateFormat: string): View => {
    if (/[lLD]/.test(dateFormat)) {
        return 'days';
    }

    if (dateFormat.includes('M')) {
        return 'months';
    }

    return dateFormat.includes('Y') ? 'years' : 'days';
};

/** Some locales have their own digits, but the ones from 0 to 9 can be entered as well. */
const getComparableText = (text: string) => {
    const zero = getDateLocaleData().zero;

    return text.toLowerCase().replace(/\D/g, (character) => {
        const digit = character.charCodeAt(0) - zero;

        return digit >= 0 && digit < 10 ? String(digit) : character;
    })
        // "p" and "p.m." are the same as "pm"
        .replace(/(\d ?[ap])\.?m?\.?(?=\W|$)/, '$1m');
};

/** Text is only accepted if it has exactly the given format. */
const parse = (value: CalendarValue, format: string): Date | undefined => {
    if (!value) {
        return undefined;
    }

    if (typeof value === 'string') {
        const date = parseDate(value, format);

        return date && getComparableText(formatDate(date, format)) === getComparableText(value) ? date : undefined;
    }

    return isNaN(value.getTime()) ? undefined : new Date(value);
};

const getToday = () => {
    const date = new Date(Date.now());
    date.setHours(0, 0, 0, 0);

    return date;
};

/** Renders the same elements as react-datetime. */
export default function Calendar({
    dateFormat,
    inputProps,
    isValidDate,
    onChange,
    open,
    renderInput,
    timeFormat,
    value,
}: Props) {
    const format = [dateFormat, timeFormat].filter(Boolean).join(' ');

    const [view, setView] = useState<View>(() => dateFormat ? getLastDateView(dateFormat) : 'time');
    // the date that is shown, which is changed by navigating
    const [viewDate, setViewDate] = useState<Date>(() => parse(value, format) || getToday());
    // the selected date is only kept as long as there is no value from outside
    const [ownDate, setOwnDate] = useState<Date | undefined>(() => parse(value, format));
    const [inputValue, setInputValue] = useState(() => {
        const date = parse(value, format);

        return date ? formatDate(date, format) : typeof value === 'string' ? value : '';
    });

    const previousValueRef = useRef(value);
    const previousFormatRef = useRef(format);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- compares with the previous rendering
    useLayoutEffect(() => {
        if (previousFormatRef.current !== format) {
            previousFormatRef.current = format;
            if (ownDate) {
                setInputValue(formatDate(ownDate, format));
            }
        }

        if (previousValueRef.current !== value) {
            previousValueRef.current = value;
            const date = parse(value, format);
            if (date) {
                setViewDate(date);
            }
        }
    });

    const selectedDate = value === undefined ? ownDate : parse(value, format);

    const handleInputChange = (event: SyntheticEvent<HTMLInputElement>) => {
        const {value} = event.currentTarget;
        const date = parse(value, format);

        setInputValue(value);
        setOwnDate(date);
        if (date) {
            setViewDate(createDate(date.getFullYear(), date.getMonth(), 1));
        }

        onChange(date ? createCalendarDate(date) : value);
    };

    const handleNavigate = (amount: number, unit: 'months' | 'years') => {
        setViewDate(addMonths(viewDate, unit === 'years' ? amount * 12 : amount));
    };

    const handleDateClick = ({currentTarget}: MouseEvent<HTMLElement>) => {
        const getNumber = (name: string) => parseInt(currentTarget.getAttribute(name) || '', 10);
        const setMonth = (date: Date, month: number) => addMonths(date, month - date.getMonth());
        const setYear = (date: Date, year: number) => addMonths(date, (year - date.getFullYear()) * 12);
        let date = new Date(viewDate);

        if (view === 'years') {
            date = setYear(date, getNumber('data-value'));
        } else if (view === 'months') {
            date = setMonth(date, getNumber('data-value'));
        } else {
            // the day is set first as in react-datetime, although it can be too high for the month which is shown
            date.setDate(getNumber('data-value'));
            date = setYear(setMonth(date, getNumber('data-month')), getNumber('data-year'));
        }

        setViewDate(date);

        if (view === getLastDateView(dateFormat)) {
            setOwnDate(date);
            setInputValue(formatDate(date, format));
            onChange(createCalendarDate(date));
        } else {
            setView(NEXT_VIEWS[view] || view);
        }
    };

    const handleTimeChange = (unit: TimeUnit, amount: number) => {
        const date = new Date(selectedDate || viewDate);
        date[`set${unit}`](amount);

        if (!value) {
            setOwnDate(date);
            setViewDate(date);
            setInputValue(formatDate(date, format));
        }

        onChange(createCalendarDate(date));
    };

    const viewProps = {
        isValidDate,
        onDateClick: handleDateClick,
        onNavigate: handleNavigate,
        onViewChange: setView,
        selectedDate,
        // every rendering has to pass a new object, the time view uses it to reset its counters
        viewDate: new Date(viewDate),
    };

    return (
        <div className={'rdt' + (open ? ' rdtOpen' : '')}>
            <div>
                {renderInput({
                    ...inputProps,
                    onChange: handleInputChange,
                    value: selectedDate ? formatDate(selectedDate, format) : inputValue,
                })}
            </div>
            <div className="rdtPicker">
                {view === 'years' && <YearsView {...viewProps} />}
                {view === 'months' && <MonthsView {...viewProps} />}
                {view === 'days' && <DaysView {...viewProps} timeFormat={timeFormat} />}
                {view === 'time' &&
                    <TimeView
                        {...viewProps}
                        dateFormat={dateFormat}
                        onTimeChange={handleTimeChange}
                        timeFormat={timeFormat}
                    />
                }
            </div>
        </div>
    );
}
