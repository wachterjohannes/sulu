import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import ArrowMenu from '../../../components/ArrowMenu';
import {translate} from '../../../utils/Translator';
import {approverName, validatorName} from './reviewers';
import workflowTransitionRequestTimelineStyles from './workflowTransitionRequestTimeline.scss';
import type {ReactNode} from 'react';
import type {WorkflowTransitionRequestApproval, WorkflowTransitionRequestData} from './types';

type Props = {
    children: ReactNode,
    request: WorkflowTransitionRequestData,
};

interface WorkflowTransitionRequestTimelineSelf {
    handleEnter: () => void,
    handleLeave: () => void,
    open: boolean,
}

type TimelineEntry = {
    id: string,
    label: string,
    name: string,
    timestamp: string,
};

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
});

function decisionTime(entry: {readonly decidedAt: string | null | undefined}): number {
    return new Date(entry.decidedAt ?? 0).getTime();
}

// Numbers the approvals 1..N in decision order. Only people count towards the gate, so a check
// carries no "n of m".
function buildApprovalRunningCounts(approvals: Array<WorkflowTransitionRequestApproval>): Map<string, number> {
    const runningCounts = new Map<string, number>();

    approvals
        .filter((approval) => approval.status === 'approved')
        .slice()
        .sort((left, right) => decisionTime(left) - decisionTime(right))
        .forEach((approval, index) => {
            runningCounts.set(approval.id, index + 1);
        });

    return runningCounts;
}

function buildEntries(request: WorkflowTransitionRequestData): Array<TimelineEntry> {
    const {required: requiredCount} = request.approvalProgress;
    const approvalRunningCounts = buildApprovalRunningCounts(request.approvals);

    const decided = [
        ...request.approvals.map((approval) => ({
            id: approval.id,
            decidedAt: approval.decidedAt,
            label: approval.status !== 'approved'
                ? translate('sulu_content.workflow_transition_request.timeline_rejected')
                : translate(
                    'sulu_content.workflow_transition_request.timeline_approved',
                    {current: approvalRunningCounts.get(approval.id) || 0, total: requiredCount}
                ),
            name: approverName(approval),
        })),
        ...request.checks
            .filter((check) => check.status !== 'pending')
            .map((check) => ({
                id: check.id,
                decidedAt: check.decidedAt,
                label: check.status === 'approved'
                    ? translate('sulu_content.workflow_transition_request.timeline_check_passed')
                    : translate('sulu_content.workflow_transition_request.timeline_rejected'),
                name: validatorName(check.validatorKey),
            })),
    ];

    const entries: Array<TimelineEntry> = decided
        .sort((left, right) => decisionTime(right) - decisionTime(left))
        .map((entry) => ({
            id: entry.id,
            label: entry.label,
            name: entry.name,
            timestamp: DATE_FORMATTER.format(decisionTime(entry)),
        }));

    entries.push({
        id: 'requested',
        label: translate('sulu_content.workflow_transition_request.timeline_requested'),
        name: request.createdBy ? request.createdBy.fullName : translate('sulu_admin.unknown_user'),
        timestamp: DATE_FORMATTER.format(new Date(request.requestedAt)),
    });

    return entries;
}

const WorkflowTransitionRequestTimeline = extendable(function WorkflowTransitionRequestTimeline(
    {children, request}: Props,
    self: WorkflowTransitionRequestTimelineSelf
) {
    const entries = buildEntries(request);

    const anchor = (
        <span
            className={workflowTransitionRequestTimelineStyles.anchor}
            onBlur={self.handleLeave}
            onFocus={self.handleEnter}
            onMouseEnter={self.handleEnter}
            onMouseLeave={self.handleLeave}
            role="button"
            tabIndex={0}
        >
            {children}
        </span>
    );

    return (
        <ArrowMenu
            anchorElement={anchor}
            backdrop={false}
            horizontalAnchorMode="center"
            open={self.open}
            skin="dark"
        >
            <div className={workflowTransitionRequestTimelineStyles.content}>
                {entries.map((entry) => (
                    <div key={entry.id}>
                        <div className={workflowTransitionRequestTimelineStyles.label}>
                            {entry.label}
                        </div>
                        <div className={workflowTransitionRequestTimelineStyles.meta}>
                            {entry.timestamp}
                            {' ・ '}
                            <span className={workflowTransitionRequestTimelineStyles.name}>{entry.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        </ArrowMenu>
    );
}, {
    setup(self) {
        self.open = false;

        self.handleEnter = action(() => {
            self.open = true;
        });

        self.handleLeave = action(() => {
            self.open = false;
        });
    },
});

decorate(WorkflowTransitionRequestTimeline, {
    open: observable,
});

export default WorkflowTransitionRequestTimeline;
