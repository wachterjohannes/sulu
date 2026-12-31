import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../../compat/extendable';
import Button from '../../../components/Button';
import Icon from '../../../components/Icon';
import workflowCheckCardStyles from './workflowCheckCard.scss';
import type {KeyboardEvent, ReactNode} from 'react';

/** `pending` is a check that has not answered yet, `waiting` an approval nobody has given yet. */
export type RowStatus = 'approved' | 'pending' | 'rejected' | 'waiting';

export type CheckRow = {
    /** Label of an inline action, e.g. retrying a validator. Without it no button is rendered. */
    actionLabel?: string | null | undefined,
    actionValue?: string | null | undefined,
    caption: string,
    comment?: string | null | undefined,
    id: string,
    status: RowStatus,
    title: string | null | undefined,
};

const STATUS_ICON: Record<RowStatus, string> = {
    approved: 'su-check',
    pending: 'su-circle-full',
    rejected: 'su-times',
    waiting: 'su-circle-full',
};

type RowProps = CheckRow & {
    onAction?: ((value: string | null | undefined) => void) | null | undefined,
};

interface WorkflowCheckRowSelf {
    clamped: boolean,
    commentRef: {current: null | HTMLElement},
    expanded: boolean,
    handleCommentClick: () => void,
    handleCommentKeyDown: (event: KeyboardEvent<HTMLElement>) => void,
    measureComment: () => void,
    renderComment: (comment: string) => ReactNode,
}

const WorkflowCheckRow = extendable(function WorkflowCheckRow(
    {actionLabel, actionValue, caption, comment, onAction, status, title}: RowProps,
    self: WorkflowCheckRowSelf
) {
    return (
        <li className={workflowCheckCardStyles.row}>
            <div className={workflowCheckCardStyles.rowMain}>
                <span className={classNames(workflowCheckCardStyles.rowIcon, workflowCheckCardStyles[status])}>
                    <Icon className={workflowCheckCardStyles.rowGlyph} name={STATUS_ICON[status]} />
                </span>
                <span className={workflowCheckCardStyles.rowContent}>
                    <span className={workflowCheckCardStyles.rowHeading}>
                        {title && <span className={workflowCheckCardStyles.rowTitle}>{title}</span>}
                        <span className={workflowCheckCardStyles.rowCaption}>{caption}</span>
                    </span>
                    {comment && self.renderComment(comment)}
                </span>
                {actionLabel && onAction && (
                    <Button
                        className={workflowCheckCardStyles.rowRetry}
                        onClick={onAction}
                        skin="link"
                        value={actionValue}
                    >
                        {actionLabel}
                    </Button>
                )}
            </div>
        </li>
    );
}, {
    setup(self) {
        self.expanded = false;
        self.clamped = false;
        self.commentRef = {current: null};

        /** Only the clamped state can be measured: expanded, the text always fits its own box. */
        self.measureComment = action(() => {
            const element = self.commentRef.current;
            if (!element || self.expanded) {
                return;
            }

            const clamped = element.scrollHeight - element.clientHeight > 1;
            if (clamped !== self.clamped) {
                self.clamped = clamped;
            }
        });

        self.handleCommentClick = action(() => {
            self.expanded = !self.expanded;
        });

        self.handleCommentKeyDown = (event: KeyboardEvent<HTMLElement>) => {
            if (event.key !== 'Enter' && event.key !== ' ') {
                return;
            }

            event.preventDefault();
            self.handleCommentClick();
        };
    },
    methods: {
        componentDidMount() {
            this.measureComment();
        },

        componentDidUpdate() {
            this.measureComment();
        },

        renderComment(comment: string): ReactNode {
            // Three lines are always readable, the rest costs a click: a folded-away comment is a
            // comment nobody reads.
            const expandable = this.clamped || this.expanded;
            const interactionProps = expandable
                ? {
                    onClick: this.handleCommentClick,
                    onKeyDown: this.handleCommentKeyDown,
                    role: 'button',
                    tabIndex: 0,
                }
                : {};

            return (
                <span
                    className={classNames(
                        workflowCheckCardStyles.rowComment,
                        {[workflowCheckCardStyles.rowCommentExpandable]: expandable}
                    )}
                    {...interactionProps}
                >
                    <span
                        className={classNames(
                            workflowCheckCardStyles.rowCommentText,
                            {[workflowCheckCardStyles.rowCommentClamped]: !this.expanded}
                        )}
                        ref={this.commentRef}
                    >
                        {comment}
                    </span>
                </span>
            );
        },
    },
});

decorate(WorkflowCheckRow, {
    clamped: observable,
    expanded: observable,
});

type Props = {
    emptyText?: string,
    /** Set in bold before the header text, the person the card is about. */
    headerAuthor?: string,
    headerCount?: string,
    /** Second header line, e.g. when the first one names a person and this dates the request. */
    headerDetail?: string,
    /** Set in red after the count. */
    headerRejected?: string,
    headerText: string,
    onAction?: ((value: string | null | undefined) => void) | null | undefined,
    rows: Array<CheckRow>,
};

/** The rows of checks or reviewers, shared by the review overlay and the pre-validation overlay. */
export default extendable(function WorkflowCheckCard({
    emptyText,
    headerAuthor,
    headerCount,
    headerDetail,
    headerRejected,
    headerText,
    onAction,
    rows,
}: Props) {
    return (
        <ul className={workflowCheckCardStyles.card}>
            <li className={workflowCheckCardStyles.header}>
                <div className={workflowCheckCardStyles.headerText}>
                    <div>
                        {headerAuthor && <strong>{headerAuthor}</strong>}
                        {headerAuthor && ' '}
                        {headerText}
                    </div>
                    {headerDetail && (
                        <div className={workflowCheckCardStyles.headerDate}>{headerDetail}</div>
                    )}
                </div>
                {headerCount && (
                    <div className={workflowCheckCardStyles.headerCount}>
                        {headerCount}
                        {headerRejected && (
                            <span className={workflowCheckCardStyles.headerRejected}>{headerRejected}</span>
                        )}
                    </div>
                )}
            </li>
            {rows.length === 0 && emptyText
                ? <li className={workflowCheckCardStyles.empty}>{emptyText}</li>
                : rows.map(({id, ...row}) => (
                    <WorkflowCheckRow {...row} id={id} key={id} onAction={onAction} />
                ))
            }
        </ul>
    );
}, {
    alwaysRenders: true,
});
