import type {MouseEvent} from 'react';
import type {View} from './Calendar';

export type TimeUnit = 'Hours' | 'Milliseconds' | 'Minutes' | 'Seconds';

/** Has the most common methods of moment, because overrides of "handleDatepickerChange" received its objects before. */
export type CalendarDate = Date & {
    clone: () => CalendarDate,
    format: (format?: string) => string,
    isValid: () => boolean,
    toDate: () => Date,
};

export type DateViewProps = {
    isValidDate: (date: Date) => boolean,
    onDateClick: (event: MouseEvent<HTMLElement>) => void,
    onNavigate: (amount: number, unit: 'months' | 'years') => void,
    onViewChange: (view: View) => void,
    selectedDate: Date | undefined,
    viewDate: Date,
};
