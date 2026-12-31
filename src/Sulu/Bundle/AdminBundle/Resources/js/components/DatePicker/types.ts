import type {MouseEvent} from 'react';
import type {View} from './Calendar';

export type TimeUnit = 'Hours' | 'Milliseconds' | 'Minutes' | 'Seconds';

export type DateViewProps = {
    onDateClick: (event: MouseEvent<HTMLElement>) => void,
    onNavigate: (amount: number, unit: 'months' | 'years') => void,
    onViewChange: (view: View) => void,
    selectedDate: Date | undefined,
    viewDate: Date,
};
