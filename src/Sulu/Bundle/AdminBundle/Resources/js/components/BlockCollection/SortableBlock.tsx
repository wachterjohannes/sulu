import React from 'react';
import log from 'loglevel';
import {computed, decorate} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import Block from '../Block';
import {translate} from '../../utils';
import SortableHandle from './SortableHandle';
import SelectionHandle from './SelectionHandle';
import type {ActionConfig} from '../Block/types';
import type {BlockActionConfig, BlockMode, RenderBlockContentCallback} from './types';

type Props<T extends string, U extends {type: T}> = {
    actions: Array<BlockActionConfig>,
    activeType: T,
    expanded: boolean,
    icons?: Array<string>,
    mode?: BlockMode,
    movable?: boolean, // @deprecated
    onCollapse?: (index: number) => void,
    onExpand?: (index: number) => void,
    onRemove?: (index: number) => void, // @deprecated
    onSelect?: (index: number) => void,
    onSettingsClick?: (index: number) => void,
    onTypeChange?: (type: T, index: number) => void,
    onUnselect?: (index: number) => void,
    renderBlockContent: RenderBlockContentCallback<T, U>,
    selected: boolean,
    sortIndex: number,
    types?: {[type: string]: string},
    value: Record<string, any>,
};

const SortableBlock = extendableGeneric(function SortableBlock<T extends string, U extends {type: T}>(
    props: Props<T, U>,
    ...[self]: Array<any>
) {
    const {
        activeType,
        expanded,
        icons,
        onCollapse,
        onExpand,
        onSettingsClick,
        renderBlockContent,
        selected,
        sortIndex,
        types,
        value,
    } = props;

    return (
        <Block
            actions={self.actions}
            activeType={activeType}
            expanded={expanded}
            handle={self.renderHandle()}
            icons={icons}
            navigationId={typeof value._id === 'string' ? value._id : undefined}
            onCollapse={onCollapse ? self.handleCollapse : undefined}
            onExpand={onExpand ? self.handleExpand : undefined}
            onSettingsClick={onSettingsClick && self.handleSettingsClick}
            onTypeChange={self.handleTypeChange}
            selected={selected}
            types={types}
        >
            {renderBlockContent(value as U, activeType, sortIndex, expanded)}
        </Block>
    );
}, {
    defaultProps: {
        actions: [],
        mode: 'sortable',
        movable: true,
        selected: false,
    },
    setup(self) {
        if (self.props.movable === false) {
            log.warn(
                'The "movable" prop of the "SortableBlock" component is deprecated since 2.5 and will ' +
                'be removed. Use the "mode" prop with "static" or "sortable" instead.'
            );
        }

        self.handleCollapse = () => {
            const {sortIndex, onCollapse} = self.props;

            if (onCollapse) {
                onCollapse(sortIndex);
            }
        };

        self.handleExpand = () => {
            const {sortIndex, onExpand} = self.props;

            if (onExpand) {
                onExpand(sortIndex);
            }
        };

        self.handleSelectionChanged = () => {
            const {sortIndex, onSelect, onUnselect, selected} = self.props;

            if (selected && onUnselect) {
                onUnselect(sortIndex);
            }

            if (!selected && onSelect) {
                onSelect(sortIndex);
            }
        };

        self.handleSettingsClick = () => {
            const {sortIndex, onSettingsClick} = self.props;

            if (onSettingsClick) {
                onSettingsClick(sortIndex);
            }
        };

        self.handleTypeChange = (type: string) => {
            const {sortIndex, onTypeChange} = self.props;

            if (onTypeChange) {
                onTypeChange(type, sortIndex);
            }
        };

        self.renderHandle = () => {
            const {mode, movable, selected} = self.props;

            if (mode === 'sortable' && movable !== false) {
                return <SortableHandle />;
            }

            if (mode === 'selectable') {
                return <SelectionHandle checked={selected} onChange={self.handleSelectionChanged} />;
            }

            return null;
        };
    },
    methods: {
        get actions(): Array<ActionConfig> {
            const {onRemove, actions, sortIndex} = this.props;

            const wrappedActions: Array<ActionConfig> = actions.map((action) => {
                if (action.type !== 'divider') {
                    return {
                        ...action,
                        onClick: () => action.onClick(sortIndex),
                    };
                }

                return action;
            });

            // @deprecated
            if (onRemove) {
                log.warn(
                    'The "onRemove" prop of the "SortableBlock" component is deprecated since 2.5 and will ' +
                    'be removed. Use the "actions" prop with an appropriate callback instead.'
                );

                return [
                    ...wrappedActions,
                    {
                        type: 'button',
                        icon: 'su-trash-alt',
                        label: translate('sulu_admin.delete'),
                        onClick: () => onRemove(sortIndex),
                    },
                ];
            }

            return wrappedActions;
        },
    },
});

decorate(SortableBlock, {
    actions: computed,
});

export default SortableBlock;
