/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React from 'react';
import {getDateLocaleData} from '../../utils/Date';
import Navigation from './Navigation';
import type {DateViewProps} from './types';

const ROWS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];

export default function MonthsView({onDateClick, onNavigate, onViewChange, selectedDate, viewDate}: DateViewProps) {
    const {shortMonths} = getDateLocaleData();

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
                        {viewDate.getFullYear()}
                    </Navigation>
                </thead>
            </table>
            <table>
                <tbody>
                    {ROWS.map((months, index) => (
                        <tr key={index}>
                            {months.map((month) => (
                                <td
                                    className={'rdtMonth' + (
                                        selectedDate
                                        && selectedDate.getFullYear() === viewDate.getFullYear()
                                        && selectedDate.getMonth() === month
                                            ? ' rdtActive'
                                            : ''
                                    )}
                                    data-value={month}
                                    key={month}
                                    onClick={onDateClick}
                                >
                                    {shortMonths[month].charAt(0).toUpperCase() + shortMonths[month].slice(1, 3)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
