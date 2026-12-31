import React from 'react';
import {computed, decorate} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import Collapsible from '../Collapsible';
import SortableHandle from './SortableHandle';
import type {ActionConfig} from '../Collapsible/types';
import type {ReactNode} from 'react';
import type {
    CollapsibleActionConfig,
    CollapsibleConfig,
    CollapsibleMode,
    RenderCollapsibleContentCallback,
} from './types';

type Props<T extends CollapsibleConfig> = {
    actions: Array<CollapsibleActionConfig>,
    expanded: boolean,
    mode: CollapsibleMode,
    onCollapse?: (index: number) => void,
    onExpand?: (index: number) => void,
    renderCollapsibleContent: RenderCollapsibleContentCallback<T>,
    sortIndex: number,
    value: T,
};

interface SortableCollapsibleSelf {
    readonly actions: Array<ActionConfig>,
    handleCollapse: () => void,
    handleExpand: () => void,
    props: Props<any>,
    renderHandle: () => ReactNode,
}

const SortableCollapsible = extendableGeneric(function SortableCollapsible<T extends CollapsibleConfig>({
    expanded,
    onCollapse,
    onExpand,
    renderCollapsibleContent,
    sortIndex,
    value,
}: Props<T>, ...[self]: Array<SortableCollapsibleSelf>) {
    return (
        <Collapsible
            actions={self.actions}
            expanded={expanded}
            handle={self.renderHandle()}
            onCollapse={onCollapse ? self.handleCollapse : undefined}
            onExpand={onExpand ? self.handleExpand : undefined}
            subtitle={value.subtitle}
            title={value.title}
        >
            {renderCollapsibleContent(value, sortIndex, expanded)}
        </Collapsible>
    );
}, {
    defaultProps: {
        actions: [],
        expanded: false,
        mode: 'sortable',
    },
    setup(self: SortableCollapsibleSelf) {
        self.handleCollapse = () => {
            const {onCollapse, sortIndex} = self.props;

            if (onCollapse) {
                onCollapse(sortIndex);
            }
        };

        self.handleExpand = () => {
            const {onExpand, sortIndex} = self.props;

            if (onExpand) {
                onExpand(sortIndex);
            }
        };

        self.renderHandle = () => {
            const {mode} = self.props;

            if (mode === 'sortable') {
                return <SortableHandle />;
            }

            return null;
        };
    },
    methods: {
        get actions(): Array<ActionConfig> {
            const {actions, sortIndex} = (this as SortableCollapsibleSelf).props;

            return actions.map((action) => ({
                ...action,
                onClick: () => action.onClick(sortIndex),
            }));
        },
    },
});

decorate(SortableCollapsible, {
    actions: computed,
});

export default SortableCollapsible;
