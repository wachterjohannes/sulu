import React from 'react';
import {extendable} from '../../compat/extendable';
import circularProgressbarStyles from './circularProgressbar.scss';

type Props = {
    hidePercentageText: boolean,
    percentage: number,
    size: number,
};

const STROKE_WIDTH = 8;
const RADIUS = 50 - STROKE_WIDTH / 2;
const CIRCUMFERENCE = Math.PI * 2 * RADIUS;
const PATH_DESCRIPTION = `
      M 50,50
      m 0,-${RADIUS}
      a ${RADIUS},${RADIUS} 0 1 1 0,${2 * RADIUS}
      a ${RADIUS},${RADIUS} 0 1 1 0,-${2 * RADIUS}
    `;

const renderPath = (ratio: number, className?: string) => (
    <path
        className={className}
        d={PATH_DESCRIPTION}
        fillOpacity={0}
        strokeWidth={STROKE_WIDTH}
        style={{
            strokeDasharray: `${CIRCUMFERENCE}px ${CIRCUMFERENCE}px`,
            strokeDashoffset: `${(1 - ratio) * CIRCUMFERENCE}px`,
        }}
    />
);

export default extendable(function CircularProgressbar({percentage, size}: Props, self) {
    return (
        <div style={{width: size, height: size}}>
            <svg
                className={circularProgressbarStyles.root + ' '}
                data-test-id="CircularProgressbar"
                viewBox="0 0 100 100"
            >
                <circle className={circularProgressbarStyles.background} cx={50} cy={50} r={50} />
                {renderPath(1)}
                {renderPath(Math.min(Math.max(percentage, 0), 100) / 100, circularProgressbarStyles.path)}
                {self.percentageText &&
                    <text className={circularProgressbarStyles.text} x={50} y={50}>{self.percentageText}</text>
                }
            </svg>
        </div>
    );
}, {
    defaultProps: {
        hidePercentageText: false,
        percentage: 0,
        size: 100,
    },
    methods: {
        get percentageText(): string | null {
            const {hidePercentageText, percentage} = this.props;

            return hidePercentageText ? null : `${percentage}%`;
        },
    },
});
