import React, {Fragment, useRef} from 'react';
import classNames from 'classnames';
import log from 'loglevel';
import {computed, decorate} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import {translate} from '../../utils';
import SortableBlock from './SortableBlock';
import sortableBlockListStyles from './sortableBlockList.scss';
import sortableHandleStyles from './sortableHandle.scss';
import useSortable from './useSortable';
import type {BlockActionConfig, BlockMode, RenderBlockContentCallback} from './types';
import type {ReactNode} from 'react';

type Props<T extends string, U extends {type: T}> = {
    blockActions: Array<BlockActionConfig>,
    disabled: boolean,
    expandedBlocks: Array<boolean>,
    generatedBlockIds: Array<number>,
    helperClass?: string,
    icons?: Array<Array<string>>,
    mode?: BlockMode,
    movable?: boolean | null, // @deprecated
    onCollapse?: (index: number) => void,
    onExpand?: (index: number) => void,
    onRemove?: (index: number) => void, // @deprecated
    onSelect?: (index: number) => void,
    onSettingsClick?: (index: number) => void,
    onSortEnd?: (indexes: {newIndex: number, oldIndex: number}) => void,
    onTypeChange?: (type: T, index: number) => void,
    onUnselect?: (index: number) => void,
    renderBlockContent: RenderBlockContentCallback<T, U>,
    renderDivider?: (aboveBlockIndex: number) => ReactNode,
    selectedBlocks: Array<boolean>,
    types?: {[type: string]: string},
    value: Array<U>,
};

const SortableBlockList = extendableGeneric(function SortableBlockList<T extends string, U extends {type: T}>(
    props: Props<T, U>,
    ...[self]: Array<any>
) {
    const {
        disabled,
        expandedBlocks,
        generatedBlockIds,
        helperClass,
        icons,
        mode,
        movable,
        onCollapse,
        onExpand,
        onSelect,
        onSettingsClick,
        onSortEnd,
        onUnselect,
        renderBlockContent,
        renderDivider,
        selectedBlocks,
        types,
        value,
    } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    useSortable(containerRef, {
        handle: `[class~="${sortableHandleStyles.sortableHandle}"]`,
        helperClass,
        // the dividers between the blocks are no items
        item: 'section',
        onSortEnd,
    });

    const sortableBlockListClass = classNames(
        sortableBlockListStyles.sortableBlockList,
        {
            [sortableBlockListStyles.disabled]: disabled,
        }
    );

    return (
        <div className={sortableBlockListClass} ref={containerRef}>
            {value && value.map((block, index) => (
                <Fragment key={index}>
                    <SortableBlock
                        actions={self.blockActions}
                        activeType={block.type}
                        expanded={!disabled && expandedBlocks[index]}
                        icons={icons && icons[index]}
                        key={generatedBlockIds[index]}
                        mode={(mode === 'sortable' && movable !== false) ? 'sortable' : mode}
                        onCollapse={onCollapse ? self.handleCollapse : undefined}
                        onExpand={onExpand ? self.handleExpand : undefined}
                        onSelect={onSelect ? self.handleSelect : undefined}
                        onSettingsClick={onSettingsClick ? self.handleSettingsClick : undefined}
                        onTypeChange={self.handleTypeChange}
                        onUnselect={onUnselect ? self.handleUnselect : undefined}
                        renderBlockContent={renderBlockContent}
                        selected={selectedBlocks[index]}
                        sortIndex={index}
                        types={types}
                        value={block}
                    />
                    {renderDivider && index < value.length - 1 && (
                        renderDivider(index)
                    )}
                </Fragment>
            ))}
        </div>
    );
}, {
    defaultProps: {
        blockActions: [],
        disabled: false,
        mode: 'sortable',
        movable: null,
    },
    setup(self) {
        if (self.props.movable === false) {
            log.warn(
                'The "movable" prop of the "SortableBlockList" component is deprecated since 2.5 and will ' +
                'be removed. Use the "mode" prop with "static" or "sortable" instead.'
            );
        }

        self.handleExpand = (index: number) => {
            const {onExpand} = self.props;
            if (onExpand) {
                onExpand(index);
            }
        };

        self.handleSelect = (index: number) => {
            const {onSelect} = self.props;
            if (onSelect) {
                onSelect(index);
            }
        };

        self.handleUnselect = (index: number) => {
            const {onUnselect} = self.props;
            if (onUnselect) {
                onUnselect(index);
            }
        };

        self.handleCollapse = (index: number) => {
            const {onCollapse} = self.props;
            if (onCollapse) {
                onCollapse(index);
            }
        };

        self.handleSettingsClick = (index: number) => {
            const {onSettingsClick} = self.props;

            if (onSettingsClick) {
                onSettingsClick(index);
            }
        };

        self.handleTypeChange = (type: string, index: number) => {
            const {onTypeChange} = self.props;

            if (onTypeChange) {
                onTypeChange(type, index);
            }
        };
    },
    methods: {
        get blockActions(): Array<BlockActionConfig> {
            const {onRemove, blockActions} = this.props;

            // @deprecated
            if (onRemove) {
                log.warn(
                    'The "onRemove" prop of the "SortableBlockList" component is deprecated since 2.5 and will ' +
                    'be removed. Use the "blockActions" prop with an appropriate callback instead.'
                );

                return [
                    ...blockActions,
                    {
                        type: 'button',
                        icon: 'su-trash-alt',
                        label: translate('sulu_admin.delete'),
                        onClick: onRemove,
                    },
                ];
            }

            return blockActions;
        },
    },
    usesHooks: true,
});

decorate(SortableBlockList, {
    blockActions: computed,
});

export default SortableBlockList;
