import React from 'react';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    colSpan?: number,
    onNextClick: () => void,
    onPreviousClick: () => void,
    onSwitchClick: () => void,
    value?: number,
};

export default function Navigation({
    children,
    colSpan,
    onNextClick,
    onPreviousClick,
    onSwitchClick,
    value,
}: Props) {
    return (
        <tr>
            <th className="rdtPrev" onClick={onPreviousClick}>
                <span>‹</span>
            </th>
            <th className="rdtSwitch" colSpan={colSpan} data-value={value} onClick={onSwitchClick}>
                {children}
            </th>
            <th className="rdtNext" onClick={onNextClick}>
                <span>›</span>
            </th>
        </tr>
    );
}
