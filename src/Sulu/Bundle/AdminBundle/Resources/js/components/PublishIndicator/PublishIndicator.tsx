import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import publishIndicatorStyles from './publishIndicator.scss';

type Props = {
    className?: string,
    draft: boolean,
    published: boolean,
    review: boolean,
};

export default extendable(function PublishIndicator({className, draft, published, review}: Props) {
    if (!draft && !published && !review) {
        return null;
    }

    return (
        <div className={classNames(publishIndicatorStyles.publishIndicator, className)}>
            {published && <span className={publishIndicatorStyles.published} />}
            {review && <span className={publishIndicatorStyles.review} />}
            {draft && <span className={publishIndicatorStyles.draft} />}
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        draft: false,
        published: false,
        review: false,
    },
});
