/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React from 'react';
import {formatDate, getDateLocaleData, getDayDifference} from '../../utils/Date';
import Navigation from './Navigation';
import {createDate} from './utils';
import type {DateViewProps} from './types';

type Props = DateViewProps & {
    timeFormat: string,
};

const WEEKS = [0, 1, 2, 3, 4, 5];
const DAYS = [0, 1, 2, 3, 4, 5, 6];

export default function DaysView({
    isValidDate,
    onDateClick,
    onNavigate,
    onViewChange,
    selectedDate,
    timeFormat,
    viewDate,
}: Props) {
    const {firstDay, months, weekdays} = getDateLocaleData();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const today = new Date(Date.now());
    // always starts with the week of the last day of the previous month
    const firstOffset = -((createDate(year, month, 0).getDay() - firstDay + 7) % 7);

    const renderDay = (offset: number) => {
        const date = createDate(year, month, firstOffset + offset);
        const difference = (date.getFullYear() - year) * 12 + date.getMonth() - month;

        let className = 'rdtDay';
        if (difference) {
            className += difference < 0 ? ' rdtOld' : ' rdtNew';
        }
        if (selectedDate && getDayDifference(date, selectedDate) === 0) {
            className += ' rdtActive';
        }
        if (getDayDifference(date, today) === 0) {
            className += ' rdtToday';
        }

        const isValid = isValidDate(date);
        if (!isValid) {
            className += ' rdtDisabled';
        }

        return (
            <td
                className={className}
                data-month={date.getMonth()}
                data-value={date.getDate()}
                data-year={date.getFullYear()}
                key={offset}
                onClick={isValid ? onDateClick : undefined}
            >
                {date.getDate()}
            </td>
        );
    };

    return (
        <div className="rdtDays">
            <table>
                <thead>
                    <Navigation
                        colSpan={5}
                        onNextClick={() => onNavigate(1, 'months')}
                        onPreviousClick={() => onNavigate(-1, 'months')}
                        onSwitchClick={() => onViewChange('months')}
                        value={month}
                    >
                        {months[month] + ' ' + year}
                    </Navigation>
                    <tr>
                        {DAYS.map((day) => (
                            <th className="dow" key={day}>{weekdays[(day + firstDay) % 7]}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {WEEKS.map((week) => (
                        <tr key={`${month}_${week}`}>
                            {DAYS.map((day) => renderDay(week * 7 + day))}
                        </tr>
                    ))}
                </tbody>
                {timeFormat &&
                    <tfoot>
                        <tr>
                            <td className="rdtTimeToggle" colSpan={7} onClick={() => onViewChange('time')}>
                                {formatDate(viewDate, timeFormat)}
                            </td>
                        </tr>
                    </tfoot>
                }
            </table>
        </div>
    );
}
