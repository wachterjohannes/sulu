import React, {useRef} from 'react';
import {extendableGeneric} from '../../compat/extendable';
import useSortable from '../BlockCollection/useSortable';
import SortableCollapsible from './SortableCollapsible';
import sortableCollapsibleListStyles from './sortableCollapsibleList.scss';
import sortableHandleStyles from './sortableHandle.scss';
import type {
    CollapsibleActionConfig,
    CollapsibleConfig,
    CollapsibleMode,
    RenderCollapsibleContentCallback,
} from './types';

type Props<T extends CollapsibleConfig> = {
    actions: Array<CollapsibleActionConfig>,
    expandedCollapsibles: Array<boolean>,
    mode: CollapsibleMode,
    onCollapse?: (index: number) => void,
    onExpand?: (index: number) => void,
    onSortEnd?: (indexes: {newIndex: number, oldIndex: number}) => void,
    renderCollapsibleContent: RenderCollapsibleContentCallback<T>,
    value: Array<T>,
};

interface SortableCollapsibleListSelf {
    handleCollapse: (index: number) => void,
    handleExpand: (index: number) => void,
    props: Props<any>,
}

export default extendableGeneric(function SortableCollapsibleList<T extends CollapsibleConfig>({
    actions,
    expandedCollapsibles,
    mode,
    onCollapse,
    onExpand,
    onSortEnd,
    renderCollapsibleContent,
    value,
}: Props<T>, ...[self]: Array<SortableCollapsibleListSelf>) {
    const containerRef = useRef<HTMLDivElement>(null);
    useSortable(containerRef, {
        handle: `[class~="${sortableHandleStyles.sortableHandle}"]`,
        onSortEnd,
    });

    return (
        <div className={sortableCollapsibleListStyles.sortableCollapsibleList} ref={containerRef}>
            {value.map((collapsible, index) => (
                <SortableCollapsible
                    actions={actions}
                    expanded={expandedCollapsibles[index]}
                    key={index}
                    mode={mode}
                    onCollapse={onCollapse ? self.handleCollapse : undefined}
                    onExpand={onExpand ? self.handleExpand : undefined}
                    renderCollapsibleContent={renderCollapsibleContent}
                    sortIndex={index}
                    value={collapsible}
                />
            ))}
        </div>
    );
}, {
    defaultProps: {
        actions: [],
        mode: 'sortable',
    },
    setup(self: SortableCollapsibleListSelf) {
        self.handleCollapse = (index: number) => {
            const {onCollapse} = self.props;

            if (onCollapse) {
                onCollapse(index);
            }
        };

        self.handleExpand = (index: number) => {
            const {onExpand} = self.props;

            if (onExpand) {
                onExpand(index);
            }
        };
    },
    usesHooks: true,
});
