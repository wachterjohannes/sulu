import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import publishIndicatorStyles from './publishIndicator.scss';

type Props = {
    className?: string,
    draft: boolean,
    published: boolean,
};

export default extendable(function PublishIndicator({className, draft, published}: Props) {
    if (!draft && !published) {
        return null;
    }

    return (
        <div className={classNames(publishIndicatorStyles.publishIndicator, className)}>
            {published && <span className={publishIndicatorStyles.published} />}
            {draft && <span className={publishIndicatorStyles.draft} />}
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        draft: false,
        published: false,
    },
});
