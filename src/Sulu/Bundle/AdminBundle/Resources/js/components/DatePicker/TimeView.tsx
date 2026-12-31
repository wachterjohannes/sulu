/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
/* eslint-disable jsx-a11y/no-static-element-interactions */
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {formatDate} from '../../utils/Date';
import type {MouseEvent} from 'react';
import type {DateViewProps, TimeUnit as Unit} from './types';

type Time = {[key in Unit]: number};

type Props = Pick<DateViewProps, 'onViewChange' | 'selectedDate' | 'viewDate'> & {
    dateFormat: string,
    onTimeChange: (unit: Unit, value: number) => void,
    timeFormat: string,
};

const REPEAT_DELAY = 500;
const REPEAT_INTERVAL = 70;

// each unit is only shown if the units before are part of the format as well
const UNITS: Array<{count: number, digits: number, pattern: RegExp, unit: Unit}> = [
    {count: 24, digits: 1, pattern: /h/i, unit: 'Hours'},
    {count: 60, digits: 2, pattern: /m/, unit: 'Minutes'},
    {count: 60, digits: 2, pattern: /s/, unit: 'Seconds'},
    {count: 1000, digits: 3, pattern: /S/, unit: 'Milliseconds'},
];

const getTime = (date: Date): Time => ({
    Hours: date.getHours(),
    Milliseconds: date.getMilliseconds(),
    Minutes: date.getMinutes(),
    Seconds: date.getSeconds(),
});

export default function TimeView({
    dateFormat,
    onTimeChange,
    onViewChange,
    selectedDate,
    timeFormat,
    viewDate,
}: Props) {
    const date = selectedDate || viewDate;
    // the time changes while the mouse button is pressed, but it is only applied when the button is released
    const [time, setTime] = useState(() => getTime(date));
    const timeRef = useRef(time);
    timeRef.current = time;
    const onTimeChangeRef = useRef(onTimeChange);
    onTimeChangeRef.current = onTimeChange;
    const stopRef = useRef<() => void>(undefined);

    useLayoutEffect(() => {
        setTime(getTime(date));
    }, [date]);

    useEffect(() => () => stopRef.current?.(), []);

    const isMeridiemShown = timeFormat.toLowerCase().includes(' a');
    const missingIndex = UNITS.findIndex(({pattern}) => !pattern.test(timeFormat));
    const units = missingIndex === -1 ? UNITS : UNITS.slice(0, missingIndex);

    const handleMouseDown = (event: MouseEvent, unit: Unit, count: number, step: number) => {
        if (event.button) {
            return;
        }

        const change = () => {
            timeRef.current = {...timeRef.current, [unit]: (timeRef.current[unit] + step + count) % count};
            setTime(timeRef.current);
        };

        let interval: ReturnType<typeof setInterval>;
        const timeout = setTimeout(() => {
            interval = setInterval(change, REPEAT_INTERVAL);
        }, REPEAT_DELAY);

        const stop = () => {
            clearTimeout(timeout);
            clearInterval(interval);
            document.body.removeEventListener('mouseup', handleMouseUp);
            document.body.removeEventListener('touchend', handleMouseUp);
        };
        const handleMouseUp = () => {
            stop();
            onTimeChangeRef.current(unit, timeRef.current[unit]);
        };

        stopRef.current?.();
        stopRef.current = stop;
        change();
        document.body.addEventListener('mouseup', handleMouseUp);
        document.body.addEventListener('touchend', handleMouseUp);
    };

    const handleMeridiemMouseDown = (event: MouseEvent) => {
        if (!event.button) {
            onTimeChange('Hours', (time.Hours + 12) % 24);
        }
    };

    const renderCounter = (
        key: string,
        label: number | string,
        onMouseDown: (event: MouseEvent, step: number) => void
    ) => (
        <div className="rdtCounter" key={key}>
            <span className="rdtBtn" onMouseDown={(event) => onMouseDown(event, 1)}>▲</span>
            <div className="rdtCount">{label}</div>
            <span className="rdtBtn" onMouseDown={(event) => onMouseDown(event, -1)}>▼</span>
        </div>
    );

    return (
        <div className="rdtTime">
            <table>
                {dateFormat &&
                    <thead>
                        <tr>
                            <td className="rdtSwitch" colSpan={4} onClick={() => onViewChange('days')}>
                                {formatDate(date, dateFormat)}
                            </td>
                        </tr>
                    </thead>
                }
                <tbody>
                    <tr>
                        <td>
                            <div className="rdtCounters">
                                {units.map(({count, digits, unit}, index) => [
                                    index > 0 && <div className="rdtCounterSeparator" key={`separator-${unit}`}>:</div>,
                                    renderCounter(
                                        unit,
                                        unit === 'Hours' && isMeridiemShown
                                            ? time.Hours % 12 || 12
                                            : String(time[unit]).padStart(digits, '0'),
                                        (event, step) => handleMouseDown(event, unit, count, step)
                                    ),
                                ])}
                                {isMeridiemShown && renderCounter(
                                    'meridiem',
                                    formatDate(viewDate, timeFormat.includes(' A') ? 'A' : 'a'),
                                    handleMeridiemMouseDown
                                )}
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
