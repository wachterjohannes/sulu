import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import WritingAssistantIcon from './icons/WritingAssistantIcon';
import TranslateIcon from './icons/TranslateIcon';
import styles from './featureBadge.scss';
import type {MouseEvent} from 'react';

type Props = {
    messages: {
        translate: string,
        writingAssistant: string,
    },
    onTranslateClick?: () => void,
    onWritingAssistantClick?: () => void,
    skin: 'white' | 'gray',
};

type Self = {
    handleClick: (event: MouseEvent) => void,
    handleTranslateClick: () => void,
    handleWritingAssistantClick: () => void,
    props: Props,
};

/**
 * @internal
 */
export default extendable(function FeatureBadge(props: Props, self: Self) {
    const {
        messages: {
            writingAssistant: writingAssistantMessage,
            translate: translateMessage,
        },
        onWritingAssistantClick,
        onTranslateClick,
        skin,
    } = props;

    const className = classNames(styles.content, styles['content' + skin.charAt(0).toUpperCase() + skin.slice(1)]);

    return (
        <div
            className={styles.container}
            onClick={self.handleClick}
            role="button"
        >
            <div className={className}>
                {onWritingAssistantClick && (
                    <button
                        className={styles.iconButton}
                        onClick={self.handleWritingAssistantClick}
                        title={writingAssistantMessage}
                        type="button"
                    >
                        <WritingAssistantIcon />
                    </button>
                )}
                {onWritingAssistantClick && onTranslateClick && <div className={styles.divider}></div>}
                {onTranslateClick && (
                    <button
                        className={styles.iconButton}
                        onClick={self.handleTranslateClick}
                        title={translateMessage}
                        type="button"
                    >
                        <TranslateIcon />
                    </button>
                )}
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleClick = (event: MouseEvent) => {
            event.stopPropagation();
        };

        self.handleWritingAssistantClick = () => {
            const {onWritingAssistantClick} = self.props;

            if (onWritingAssistantClick) {
                onWritingAssistantClick();
            }
        };

        self.handleTranslateClick = () => {
            const {onTranslateClick} = self.props;

            if (onTranslateClick) {
                onTranslateClick();
            }
        };
    },
});
