/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React from 'react';
import {getDateLocaleData} from '../../utils/Date';
import Navigation from './Navigation';
import {createDate, hasValidDate} from './utils';
import type {DateViewProps} from './types';

const ROWS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];

export default function MonthsView({
    isValidDate,
    onDateClick,
    onNavigate,
    onViewChange,
    selectedDate,
    viewDate,
}: DateViewProps) {
    const {shortMonths} = getDateLocaleData();
    const year = viewDate.getFullYear();

    const renderMonth = (month: number) => {
        const isValid = hasValidDate(createDate(year, month, 1), createDate(year, month + 1, 0), isValidDate);

        let className = 'rdtMonth';
        if (!isValid) {
            className += ' rdtDisabled';
        }
        if (selectedDate && selectedDate.getFullYear() === year && selectedDate.getMonth() === month) {
            className += ' rdtActive';
        }

        return (
            <td
                className={className}
                data-value={month}
                key={month}
                onClick={isValid ? onDateClick : undefined}
            >
                {shortMonths[month].charAt(0).toUpperCase() + shortMonths[month].slice(1, 3)}
            </td>
        );
    };

    return (
        <div className="rdtMonths">
            <table>
                <thead>
                    <Navigation
                        colSpan={2}
                        onNextClick={() => onNavigate(1, 'years')}
                        onPreviousClick={() => onNavigate(-1, 'years')}
                        onSwitchClick={() => onViewChange('years')}
                    >
                        {year}
                    </Navigation>
                </thead>
            </table>
            <table>
                <tbody>
                    {ROWS.map((months, index) => (
                        <tr key={index}>
                            {months.map(renderMonth)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
