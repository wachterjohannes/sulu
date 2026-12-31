import React, {Fragment} from 'react';
import {observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {Button} from '../../components';
import {TextEditor} from '../../containers';
import {translate} from '../../utils';
import ReplyIcon from './ReplyIcon';
import messageStyles from './message.scss';
import type {ReactNode} from 'react';

type Props = {
    collapsed: boolean,
    command: string,
    displayActions: boolean,
    expert: string | null | undefined,
    index: number,
    isLoading: boolean,
    locale: string,
    onClick?: (index: number) => void,
    onCopy: (text: string) => void,
    onInsert: (text: string) => void,
    onRetry: (index: number) => void,
    text: string,
    title?: string,
    type: 'text_line' | 'text_area' | 'text_editor',
};

const MAX_LENGTH = 80;

type Self = {
    handleOnClick: () => void,
    handleOnCopy: () => void,
    handleOnInsert: () => void,
    handleOnRetry: () => void,
    handleTextEditorChange: () => void,
    props: Props,
    renderTextComponent: () => ReactNode,
    trimText: (text: string) => string,
};

/**
 * @internal
 */
export default extendable(function Message(props: Props, self: Self) {
    const {
        title,
        text,
        expert,
        command,
        collapsed,
        index,
        isLoading,
        displayActions,
    } = props;

    if (text === '') {
        return null;
    }

    const commandTitle = (title || command).substring(0, MAX_LENGTH);

    const content = (
        <Fragment>
            {commandTitle &&
                <div className={messageStyles.command}>
                    {commandTitle}
                    {expert && <div className={messageStyles.expert}>{expert}</div>}
                </div>
            }

            <div
                className={messageStyles.message}
                onClick={self.handleOnClick}
                role="button"
            >
                <div className={classNames(messageStyles.text, {[messageStyles.selectedText]: index === 0})}>
                    {self.renderTextComponent()}
                </div>

                {displayActions && !collapsed &&
                    <div className={messageStyles.actions}>
                        <Button
                            className={messageStyles.insertButton}
                            disabled={isLoading}
                            onClick={self.handleOnInsert}
                            size="small"
                            skin="primary"
                        >{translate('sulu_admin.insert')}</Button>
                        <Button
                            disabled={isLoading}
                            icon="su-sync"
                            onClick={self.handleOnRetry}
                            size="small"
                            skin="icon"
                        />
                        <Button
                            disabled={isLoading}
                            icon="su-copy"
                            onClick={self.handleOnCopy}
                            size="small"
                            skin="icon"
                        />
                    </div>
                }
            </div>
        </Fragment>
    );

    // index 0 is the selected text, not a reply to it
    if (index === 0) {
        return content;
    }

    return (
        <div className={messageStyles.reply}>
            <span className={messageStyles.replyIcon}><ReplyIcon /></span>
            <div className={messageStyles.replyContent}>
                {content}
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleOnRetry = () => {
            const {
                index,
                onRetry,
            } = self.props;

            onRetry(index);
        };

        self.handleOnCopy = () => {
            const {
                text,
                onCopy,
            } = self.props;

            onCopy(text);
        };

        self.handleOnInsert = () => {
            const {
                text,
                onInsert,
            } = self.props;

            onInsert(text);
        };

        self.handleOnClick = () => {
            const {
                index,
                onClick,
            } = self.props;
            if (!onClick) {
                return;
            }

            onClick(index);
        };

        self.trimText = (text: string) => {
            // strip html tags
            text = text?.replace(/<\/?[^>]+(>|$)/g, '') ?? '';
            if (text.length <= 100) {
                return text;
            }

            const firstPartEnd = text.lastIndexOf(' ', 70);
            const firstPart = firstPartEnd !== -1 ? text.substring(0, firstPartEnd) : text.substring(0, 70);

            const lastPartStart = text.slice(-20).indexOf(' ');
            const lastPart = lastPartStart !== -1
                ? text.substring(text.length - 20 + lastPartStart + 1)
                : text.substring(text.length - 20);

            return `${firstPart} ... ${lastPart}`;
        };

        self.renderTextComponent = () => {
            const {
                type,
                text,
                collapsed,
                locale,
            } = self.props;

            if (collapsed) {
                return self.trimText(text);
            }

            if (type !== 'text_editor') {
                return text;
            }

            return (
                <div className={messageStyles.textEditor}>
                    <TextEditor
                        adapter="ckeditor5"
                        disabled={true}
                        locale={observable.box(locale)}
                        onChange={self.handleTextEditorChange}
                        value={text}
                    />
                </div>
            );
        };

        self.handleTextEditorChange = () => {
            // do nothing as text editor is always disabled
        };
    },
});
