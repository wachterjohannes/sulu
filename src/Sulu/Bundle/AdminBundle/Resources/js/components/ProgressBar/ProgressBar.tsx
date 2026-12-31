import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import progressBarStyles from './progressBar.scss';

type Props = {
    max: number,
    skin: 'progress' | 'success' | 'error' | 'warning',
    value: number,
};

interface ProgressBarSelf {
    max: number,
    props: Props,
    value: number,
}

export default extendable(function ProgressBar({skin}: Props, self: ProgressBarSelf) {
    const className = classNames(progressBarStyles.progressBar, progressBarStyles[skin]);

    return (
        <progress className={className} max={self.max} value={self.value}>
            {(self.value / self.max) * 100}%
        </progress>
    );
}, {
    defaultProps: {
        skin: 'progress',
    },
    methods: {
        get max(): number {
            const {max} = this.props;

            if (max < 1) {
                return 1;
            }

            return max;
        },

        get value(): number {
            const {value} = this.props;

            if (value < 0) {
                return 0;
            }

            if (value > this.max) {
                return this.max;
            }

            return value;
        },
    },
});
