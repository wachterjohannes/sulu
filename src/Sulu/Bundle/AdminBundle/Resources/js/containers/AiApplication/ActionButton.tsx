import React from 'react';
import {extendable} from '../../compat/extendable';
import styles from './feedbackButton.scss';
import FeedbackIcon from './icons/ActionIcon';

type Props = {
    messages: {
        title: string,
    },
    onClick: () => void,
};

/**
 * @internal
 */
export default extendable(function ActionButton({onClick, messages: {title}}: Props) {
    return (
        <div className={styles.feedbackContainer}>
            <div className={styles.feedbackTab} onClick={onClick} role="button">
                <span className={styles.feedbackIcon}>
                    <FeedbackIcon />
                </span>
                {title}
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
});
