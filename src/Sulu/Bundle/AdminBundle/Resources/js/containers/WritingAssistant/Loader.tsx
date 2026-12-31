import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import ReplyIcon from './ReplyIcon';
import loaderStyles from './loader.scss';
import messageStyles from './message.scss';

type Props = {
    commandTitle: string,
    expert: string,
};

/**
 * @internal
 */
export default extendable(function Loader({commandTitle, expert}: Props) {
    // the pending answer takes the same shape as a finished one, so the list does not jump once it arrives
    return (
        <div className={messageStyles.reply}>
            <span className={messageStyles.replyIcon}><ReplyIcon /></span>
            <div className={messageStyles.replyContent}>
                <div className={messageStyles.command}>
                    {commandTitle}
                    <div className={messageStyles.expert}>{expert}</div>
                </div>
                <div className={messageStyles.message}>
                    <div className={loaderStyles.skeletonLoader}></div>
                    <div className={loaderStyles.skeletonLoader}></div>
                    <div className={classNames(loaderStyles.skeletonLoader, loaderStyles.short)}></div>
                </div>
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
});
