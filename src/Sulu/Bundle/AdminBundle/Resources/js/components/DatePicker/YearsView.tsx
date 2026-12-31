/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React from 'react';
import Navigation from './Navigation';
import {createDate, hasValidDate} from './utils';
import type {DateViewProps} from './types';

const ROWS = [[-1, 0, 1, 2], [3, 4, 5, 6], [7, 8, 9, 10]];

export default function YearsView({
    isValidDate,
    onDateClick,
    onNavigate,
    onViewChange,
    selectedDate,
    viewDate,
}: DateViewProps) {
    const selectedYear = selectedDate?.getFullYear();
    const decade = Math.trunc(viewDate.getFullYear() / 10) * 10;

    const renderYear = (year: number) => {
        const isValid = hasValidDate(createDate(year, 0, 1), createDate(year, 11, 31), isValidDate);

        let className = 'rdtYear';
        if (!isValid) {
            className += ' rdtDisabled';
        }
        if (selectedYear === year) {
            className += ' rdtActive';
        }

        return (
            <td
                className={className}
                data-value={year}
                key={year}
                onClick={isValid ? onDateClick : undefined}
            >
                {year}
            </td>
        );
    };

    return (
        <div className="rdtYears">
            <table>
                <thead>
                    <Navigation
                        onNextClick={() => onNavigate(10, 'years')}
                        onPreviousClick={() => onNavigate(-10, 'years')}
                        onSwitchClick={() => onViewChange('years')}
                    >
                        {`${decade}-${decade + 9}`}
                    </Navigation>
                </thead>
            </table>
            <table>
                <tbody>
                    {ROWS.map((offsets, index) => (
                        <tr key={index}>
                            {offsets.map((offset) => renderYear(decade + offset))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
