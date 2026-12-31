import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import segmentCounterStyles from './segmentCounter.scss';

type Props = {
    delimiter: string,
    max: number,
    value: string | null | undefined,
};

export default extendable(function SegmentCounter({delimiter, max, value}: Props) {
    const segmentsLeft = max - (value ? value.split(delimiter).length : 0);

    const segmentsLeftLabelClass = classNames(
        segmentCounterStyles.segmentCounter,
        {
            [segmentCounterStyles.exceeded]: segmentsLeft < 0,
        }
    );

    return (
        <label className={segmentsLeftLabelClass}>
            {segmentsLeft} {translate('sulu_admin.segments_left')}
        </label>
    );
}, {
    alwaysRenders: true,
});
