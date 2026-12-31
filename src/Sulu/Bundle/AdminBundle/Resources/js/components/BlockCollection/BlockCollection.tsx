import React from 'react';
import {action, computed, decorate, observable, toJS, reaction, runInAction} from 'mobx';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import {arrayMove, translate, clipboard} from '../../utils';
import Button from '../Button';
import BlockToolbar from '../BlockToolbar';
import Icon from '../Icon';
import Sticky from '../Sticky';
import SortableBlockList from './SortableBlockList';
import blockCollectionStyles from './blockCollection.scss';
import type {BlockActionConfig, BlockMode, Message, RenderBlockContentCallback} from './types';
import type {ReactNode, Ref} from 'react';

type Props<T extends string, U extends {_id?: string, type: T}> = {
    addButtonText?: string | null | undefined,
    collapsable: boolean,
    defaultType: T,
    disabled: boolean,
    generateBlockIds?: (count: number) => Promise<Array<string>>,
    icons?: Array<Array<string>>,
    maxOccurs?: number | null | undefined,
    minOccurs?: number | null | undefined,
    movable: boolean,
    onChange: (value: Array<U>) => void,
    onDisplaySnackbar?: (message: Message) => void,
    onSettingsClick?: (index: number) => void,
    onSortEnd?: (oldIndex: number, newIndex: number) => void,
    pasteButtonText?: string | null | undefined,
    ref?: Ref<BlockCollectionSelf<T, U>>,
    renderBlockContent: RenderBlockContentCallback<T, U>,
    types?: {[key in T]: string},
    value: Array<U>,
};

interface BlockCollectionSelf<T extends string = any, U extends {_id?: string, type: T} = any> {
    readonly blockActions: Array<BlockActionConfig>,
    copyBlocks: (indexes: Array<number>, shouldDisplaySnackbar?: boolean) => void,
    cutBlocks: (indexes: Array<number>) => void,
    duplicateBlocks: (indexes: Array<number>, insertAfterIndex: number) => Promise<void>,
    ensureBlockIds: () => Promise<void>,
    expandedBlocks: Array<boolean>,
    fillArrays: () => Promise<void>,
    fillArraysDisposer?: () => void,
    generatedBlockIds: Array<number>,
    handleAddBlock: (insertionIndex: number) => Promise<void>,
    handleAddButtonClick: (value: number) => void,
    handleBlockToolbarCancel: () => void,
    handleBlockToolbarSelectAll: () => void,
    handleBlockToolbarUnselectAll: () => void,
    handleClickCollapseAll: () => void,
    handleClickExpandAll: () => void,
    handleClickSelectMultiple: () => void,
    handleCollapse: (index: number) => void,
    handleCopyBlock: (index: number) => void,
    handleCopySelectedBlocks: () => void,
    handleCutBlock: (index: number) => void,
    handleCutSelectedBlocks: () => void,
    handleDuplicateBlock: (index: number) => void,
    handleDuplicateSelectedBlocks: () => void,
    handleExpand: (index: number) => void,
    handlePasteBlocks: (insertionIndex: number) => Promise<void>,
    handlePasteButtonClick: (value: number) => void,
    handleRemoveBlock: (index: number) => void,
    handleRemoveSelectedBlocks: () => void,
    handleSelect: (index: number) => void,
    handleSettingsClick: (index: number) => void,
    handleSortEnd: (indexes: {newIndex: number, oldIndex: number}) => void,
    handleTypeChange: (type: T, index: number) => void,
    handleUnselect: (index: number) => void,
    readonly hasMaximumReached: boolean,
    readonly hasMinimumReached: boolean,
    isFillingArrays: boolean,
    isGeneratingIds: boolean,
    mode: BlockMode,
    pasteableBlocks: Array<U>,
    props: Props<T, U>,
    removeBlockIds: (block?: any) => any,
    removeBlocks: (indexes: Array<number>, shouldDisplaySnackbar?: boolean) => void,
    renderAddButton: (aboveBlockIndex: number) => ReactNode,
    renderBlockToolbar: (isSticky: boolean) => ReactNode,
    renderBlockToolbarButton: () => ReactNode,
    readonly selectedBlockIndexes: Array<number>,
    selectedBlocks: Array<boolean>,
    setPasteableBlocksDisposer?: () => void,
}

const BLOCKS_CLIPBOARD_KEY = 'blocks';

/** Adds the state of new blocks, which are expanded and not selected. */
const insertBlockStates = (self: BlockCollectionSelf, index: number, count: number) => {
    self.expandedBlocks.splice(index, 0, ...new Array(count).fill(true));
    self.selectedBlocks.splice(index, 0, ...new Array(count).fill(false));
    self.generatedBlockIds.splice(index, 0, ...createGeneratedBlockIds(count));
};

const createGeneratedBlockIds = (count: number): Array<number> =>
    Array.from({length: count}, () => ++BlockCollection.idCounter);

const setAll = (flags: Array<boolean>, value: boolean) => {
    flags.forEach((_, index) => {
        flags[index] = value;
    });
};

const requestNewBlockIds = async(generateBlockIds: (count: number) => Promise<Array<string>>, count: number) => {
    const blockIds = await generateBlockIds(count);

    if (!Array.isArray(blockIds) || blockIds.length !== count) {
        throw new Error(`generateBlockIds must return an array with exactly ${count} element`);
    }

    if (blockIds.some((blockId) => blockId === undefined || blockId === null)) {
        throw new Error('generateBlockIds returned an invalid ID');
    }

    return blockIds;
};

/** The field components apply their default values in their constructors. */
const createBlocks = (type: string, count: number, blockIds?: Array<string>) =>
    Array.from({length: count}, (_, index) => blockIds ? {type, _id: blockIds[index]} : {type});

/** Copies without ids (including nested blocks) if ids are generated, because every copy gets new ones. */
const cloneBlocks = (
    self: BlockCollectionSelf,
    value: Array<any>,
    indexes: Array<number>
): Array<Record<string, any>> => indexes.map((index) => {
    const block = toJS(value[index]);

    return self.props.generateBlockIds ? self.removeBlockIds(block) : {...block};
});

const insertBlocks = (value: Array<any>, index: number, blocks: Array<any>): Array<any> =>
    [...value.slice(0, index), ...blocks, ...value.slice(index)];

const methods: ThisType<BlockCollectionSelf> & Record<string, any> = {
    componentDidUpdate(prevProps: Props<any, any>) {
        const {generateBlockIds, value} = this.props;

        // only blocks of a new value can have no id
        if (generateBlockIds && prevProps.value !== value && value && value.some((block) => !block._id)) {
            this.ensureBlockIds();
        }
    },

    componentWillUnmount() {
        this.fillArraysDisposer?.();
        this.setPasteableBlocksDisposer?.();
    },

    get selectedBlockIndexes(): Array<number> {
        return this.selectedBlocks.flatMap((selected, index) => selected ? [index] : []);
    },

    get hasMaximumReached() {
        const {maxOccurs, value} = this.props;

        return !!maxOccurs && value.length >= maxOccurs;
    },

    get hasMinimumReached() {
        const {minOccurs, value} = this.props;

        return !!minOccurs && value.length <= minOccurs;
    },

    get blockActions(): Array<BlockActionConfig> {
        const blockActions: Array<BlockActionConfig> = [];

        blockActions.push({
            type: 'button',
            icon: 'su-copy',
            label: translate('sulu_admin.copy'),
            onClick: this.handleCopyBlock,
        });

        if (!this.hasMinimumReached) {
            blockActions.push({
                type: 'button',
                icon: 'su-scissors',
                label: translate('sulu_admin.cut'),
                onClick: this.handleCutBlock,
            });
        }

        if (!this.hasMaximumReached) {
            blockActions.push({
                type: 'button',
                icon: 'su-duplicate',
                label: translate('sulu_admin.duplicate'),
                onClick: this.handleDuplicateBlock,
            });
        }

        if (!this.hasMinimumReached) {
            if (blockActions.length > 0) {
                blockActions.push({
                    type: 'divider',
                });
            }

            blockActions.push({
                type: 'button',
                icon: 'su-trash-alt',
                label: translate('sulu_admin.delete'),
                onClick: this.handleRemoveBlock,
            });
        }

        return blockActions;
    },
};

const BlockCollection = extendableGeneric(function BlockCollection<T extends string, U extends {_id?: string, type: T}>(
    {
        collapsable,
        disabled,
        icons,
        onSettingsClick,
        renderBlockContent,
        types,
        value,
    }: Props<T, U>,
    ...[self]: Array<BlockCollectionSelf<T, U>>
) {
    return (
        <section className={blockCollectionStyles.blocks}>
            {
                value.length > 1 ? (
                    self.mode === 'selectable'
                        ? <Sticky top={10}>
                            {self.renderBlockToolbar}
                        </Sticky>
                        : self.renderBlockToolbarButton()
                ) : null
            }

            <div className={blockCollectionStyles.spacer} />

            <SortableBlockList
                blockActions={self.blockActions}
                disabled={disabled}
                expandedBlocks={self.expandedBlocks}
                generatedBlockIds={self.generatedBlockIds}
                helperClass={blockCollectionStyles.dragging}
                icons={icons}
                mode={self.mode}
                onCollapse={collapsable ? self.handleCollapse : undefined}
                onExpand={collapsable ? self.handleExpand : undefined}
                onSelect={self.handleSelect}
                onSettingsClick={onSettingsClick ? self.handleSettingsClick : undefined}
                onSortEnd={self.handleSortEnd}
                onTypeChange={self.handleTypeChange}
                onUnselect={self.handleUnselect}
                renderBlockContent={renderBlockContent}
                renderDivider={self.renderAddButton}
                selectedBlocks={self.selectedBlocks}
                types={types}
                value={value}
            />
            {self.renderAddButton(value.length - 1)}
        </section>
    );
}, {
    defaultProps: {
        collapsable: true,
        disabled: false,
        movable: true,
        value: [],
    },
    setup(self: BlockCollectionSelf) {
        self.pasteableBlocks = [];
        self.generatedBlockIds = [];
        self.expandedBlocks = [];
        self.selectedBlocks = [];
        self.mode = 'sortable';
        self.isGeneratingIds = false;
        self.isFillingArrays = false;

        self.removeBlockIds = (block?: any): any => {
            if (typeof block !== 'object' || block === null) {
                return block;
            }

            if (Array.isArray(block)) {
                return block.map((item) => self.removeBlockIds(item));
            }

            const cleanedBlock = {...block};

            // Remove _id from current level
            if ('_id' in cleanedBlock) {
                delete cleanedBlock._id;
            }

            // Recursively process nested objects
            Object.keys(cleanedBlock).forEach((key) => {
                if (typeof cleanedBlock[key] === 'object' && cleanedBlock[key] !== null) {
                    cleanedBlock[key] = self.removeBlockIds(cleanedBlock[key]);
                }
            });

            return cleanedBlock;
        };

        self.ensureBlockIds = action(async() => {
            const {generateBlockIds, onChange, value} = self.props;

            // Prevent multiple simultaneous ID generation operations
            if (self.isGeneratingIds || !value || !generateBlockIds) {
                return;
            }

            // Find all blocks without IDs
            const blocksWithoutIds = value.filter((block) => !block._id);

            if (blocksWithoutIds.length === 0) {
                return;
            }

            self.isGeneratingIds = true;

            try {
                // Generate IDs for all blocks without IDs
                const generatedIds = await generateBlockIds(blocksWithoutIds.length);

                // Ensure generated IDs is a valid array
                if (!generatedIds || !Array.isArray(generatedIds) || generatedIds.length !== blocksWithoutIds.length) {
                    return;
                }

                // Update the value with the generated IDs
                let generatedIdIndex = 0;
                const updatedValue = value.map((block) => {
                    if (!block._id) {
                        return {...block, _id: generatedIds[generatedIdIndex++]};
                    }
                    return block;
                });

                onChange(updatedValue);
            } finally {
                self.isGeneratingIds = false;
            }
        });

        self.fillArrays = action(async() => {
            const {collapsable, defaultType, generateBlockIds, minOccurs, onChange, value} = self.props;
            const {expandedBlocks, generatedBlockIds, selectedBlocks} = self;

            // Prevent concurrent executions
            if (self.isFillingArrays || !value) {
                return;
            }

            self.isFillingArrays = true;

            try {
                if (expandedBlocks.length > value.length) {
                    expandedBlocks.splice(value.length);
                }

                if (selectedBlocks.length > value.length) {
                    selectedBlocks.splice(value.length);
                }

                if (generatedBlockIds.length > value.length) {
                    generatedBlockIds.splice(value.length);
                }

                expandedBlocks.push(...new Array(value.length - expandedBlocks.length).fill(!collapsable));
                selectedBlocks.push(...new Array(value.length - selectedBlocks.length).fill(false));
                generatedBlockIds.push(...createGeneratedBlockIds(value.length - generatedBlockIds.length));

                if (minOccurs && value.length < minOccurs) {
                    const newBlockCount = minOccurs - value.length;
                    let blockIds: Array<string> | undefined;

                    try {
                        blockIds = generateBlockIds && await requestNewBlockIds(generateBlockIds, newBlockCount);
                    } catch (error) {
                        // no blocks are added without valid ids to keep the state consistent
                        return;
                    }

                    runInAction(() => {
                        insertBlockStates(self, self.expandedBlocks.length, newBlockCount);
                        onChange([...value, ...createBlocks(defaultType, newBlockCount, blockIds)]);
                    });
                }
            } finally {
                self.isFillingArrays = false;
            }
        });

        self.handleAddBlock = action(async(insertionIndex: number) => {
            const {defaultType, generateBlockIds, onChange, value} = self.props;

            if (self.hasMaximumReached) {
                throw new Error('The maximum amount of blocks has already been reached!');
            }

            if (value) {
                const blockIds = generateBlockIds && await requestNewBlockIds(generateBlockIds, 1);

                runInAction(() => {
                    insertBlockStates(self, insertionIndex, 1);
                    onChange(insertBlocks(value, insertionIndex, createBlocks(defaultType, 1, blockIds)));
                });
            }
        });

        self.handleAddButtonClick = (value: number) => {
            self.handleAddBlock(value);
        };

        self.handlePasteButtonClick = (value: number) => {
            self.handlePasteBlocks(value);
        };

        self.handlePasteBlocks = action(async(insertionIndex: number) => {
            const {generateBlockIds, onChange, onDisplaySnackbar, value} = self.props;

            if (self.hasMaximumReached) {
                throw new Error('The maximum amount of blocks has already been reached!');
            }

            if (!value) {
                return;
            }

            insertBlockStates(self, insertionIndex, self.pasteableBlocks.length);

            // Generate IDs for all blocks being pasted (paste always gets new IDs)
            let generatedIds: Array<string> = [];
            if (generateBlockIds) {
                generatedIds = await generateBlockIds(self.pasteableBlocks.length);
            }

            const newElements = self.pasteableBlocks.map((block, index) => {
                // paste block with default type if type of block in clipboard is not known
                const newBlock = !self.props.types?.[block.type]
                    ? {...block, type: self.props.defaultType}
                    : {...block};

                // Paste always generates new IDs (remove old _id and assign new one)
                if (generateBlockIds) {
                    newBlock._id = generatedIds[index];
                }

                return newBlock;
            });

            onChange(insertBlocks(value, insertionIndex, newElements));
            clipboard.set(BLOCKS_CLIPBOARD_KEY, undefined);

            if (onDisplaySnackbar) {
                onDisplaySnackbar({
                    type: 'info',
                    text: translate('sulu_admin.%count%_blocks_pasted', {count: newElements.length}),
                    icon: 'su-copy',
                });
            }
        });

        self.handleRemoveBlock = (index: number) => {
            self.removeBlocks([index]);
        };

        self.handleRemoveSelectedBlocks = () => {
            self.removeBlocks(self.selectedBlockIndexes);
        };

        self.removeBlocks = action((indexes: Array<number>, shouldDisplaySnackbar: boolean = true) => {
            const {onChange, onDisplaySnackbar, movable, value} = self.props;

            if (!value) {
                return;
            }

            indexes.forEach(( index, count) => {
                if (self.hasMinimumReached) {
                    // TODO throw snackbar message or maybe its not required as fillArrays already refill the array
                    throw new Error('The minimum amount of blocks has already been reached!');
                }

                const currentRemoveIndex = index - count;

                self.expandedBlocks.splice(currentRemoveIndex, 1);
                self.selectedBlocks.splice(currentRemoveIndex, 1);
                self.generatedBlockIds.splice(currentRemoveIndex, 1);
            });

            if (self.generatedBlockIds.length < 2 && self.mode === 'selectable') {
                self.mode = movable ? 'sortable' : 'static';
            }

            onChange(value.filter((_, index) => indexes.indexOf(index) === -1));

            if (shouldDisplaySnackbar && onDisplaySnackbar) {
                onDisplaySnackbar({
                    type: 'info',
                    text: translate('sulu_admin.%count%_blocks_removed', {count: indexes.length}),
                    icon: 'su-trash-alt',
                });
            }
        });

        self.handleDuplicateSelectedBlocks = () => {
            const {value} = self.props;

            self.duplicateBlocks(self.selectedBlockIndexes, value.length);
        };

        self.handleDuplicateBlock = (index: number) => {
            self.duplicateBlocks([index], index);
        };

        self.duplicateBlocks = action(async(indexes: Array<number>, insertAfterIndex: number) => {
            const {generateBlockIds, onChange, onDisplaySnackbar, value} = self.props;

            if (!value || indexes.length === 0) {
                return;
            }

            // Validate maximum limit before any operations
            if (value.length + indexes.length > (self.props.maxOccurs || Infinity)) {
                throw new Error('The maximum amount of blocks has already been reached!');
            }

            const insertionIndex = insertAfterIndex + 1;

            // Update tracking arrays BEFORE async operations (must be in action context)
            insertBlockStates(self, insertionIndex, indexes.length);

            // Generate all IDs upfront in a single batch request
            let generatedIds: Array<string> = [];
            if (generateBlockIds) {
                generatedIds = await generateBlockIds(indexes.length);
            }

            // Build all duplicated blocks from the ORIGINAL value array
            const duplicatedBlocks = cloneBlocks(self, value, indexes);
            duplicatedBlocks.forEach((duplicatedBlock, index) => {
                // Assign new ID to top-level block
                if (generatedIds.length > index) {
                    duplicatedBlock._id = generatedIds[index];
                }
            });

            onChange(insertBlocks(value, insertionIndex, duplicatedBlocks));

            if (onDisplaySnackbar) {
                onDisplaySnackbar({
                    type: 'info',
                    text: translate('sulu_admin.%count%_blocks_duplicated', {count: indexes.length}),
                    icon: 'su-duplicate',
                });
            }
        });

        self.handleCopySelectedBlocks = () => {
            self.copyBlocks(self.selectedBlockIndexes);
        };

        self.handleCopyBlock = (index: number) => {
            self.copyBlocks([index]);
        };

        self.copyBlocks = (indexes: Array<number>, shouldDisplaySnackbar: boolean = true) => {
            const {onDisplaySnackbar, value} = self.props;

            if (!value) {
                return;
            }

            clipboard.set(BLOCKS_CLIPBOARD_KEY, cloneBlocks(self, value, indexes));

            if (shouldDisplaySnackbar && onDisplaySnackbar) {
                onDisplaySnackbar({
                    type: 'info',
                    text: translate('sulu_admin.%count%_blocks_copied', {count: indexes.length}),
                    icon: 'su-copy',
                });
            }
        };

        self.handleCutSelectedBlocks = () => {
            self.cutBlocks(self.selectedBlockIndexes);
        };

        self.handleCutBlock = (index: number) => {
            self.cutBlocks([index]);
        };

        self.cutBlocks = (indexes: Array<number>) => {
            const {onDisplaySnackbar, value} = self.props;

            if (!value) {
                return;
            }

            clipboard.set(BLOCKS_CLIPBOARD_KEY, cloneBlocks(self, value, indexes));
            self.removeBlocks(indexes, false);

            if (onDisplaySnackbar) {
                onDisplaySnackbar({
                    type: 'info',
                    text: translate('sulu_admin.%count%_blocks_cut', {count: indexes.length}),
                    icon: 'su-cut',
                });
            }
        };

        self.handleSortEnd = action(({newIndex, oldIndex}: {newIndex: number, oldIndex: number}) => {
            const {onChange, onSortEnd, value} = self.props;

            self.expandedBlocks = arrayMove(self.expandedBlocks, oldIndex, newIndex);
            self.selectedBlocks = arrayMove(self.selectedBlocks, oldIndex, newIndex);
            self.generatedBlockIds = arrayMove(self.generatedBlockIds, oldIndex, newIndex);
            onChange(arrayMove(value, oldIndex, newIndex));

            if (onSortEnd) {
                onSortEnd(oldIndex, newIndex);
            }
        });

        self.handleCollapse = action((index: number) => {
            self.expandedBlocks[index] = false;
        });

        self.handleExpand = action((index: number) => {
            self.expandedBlocks[index] = true;
        });

        self.handleSelect = action((index: number) => {
            self.selectedBlocks[index] = true;
        });

        self.handleUnselect = action((index: number) => {
            self.selectedBlocks[index] = false;
        });

        self.handleSettingsClick = (index: number) => {
            const {onSettingsClick} = self.props;

            if (onSettingsClick) {
                onSettingsClick(index);
            }
        };

        self.handleTypeChange = action((type: string, index: number) => {
            const {onChange, value} = self.props;
            const newValue = toJS(value);
            newValue[index].type = type;
            onChange(newValue);
        });

        self.renderAddButton = (aboveBlockIndex: number) => {
            const {addButtonText, pasteButtonText, disabled, value} = self.props;
            const isDividerButton = aboveBlockIndex < value.length - 1;

            const containerClass = classNames(
                blockCollectionStyles.addButtonContainer,
                {
                    [blockCollectionStyles.addButtonDivider]: isDividerButton,
                }
            );

            return (
                <div className={containerClass}>
                    <Button
                        className={blockCollectionStyles.addButton}
                        disabled={disabled || self.hasMaximumReached}
                        icon="su-plus"
                        onClick={self.handleAddButtonClick}
                        skin="secondary"
                        value={aboveBlockIndex + 1}
                    >
                        {addButtonText ? addButtonText : translate('sulu_admin.add_block')}
                    </Button>
                    {self.pasteableBlocks.length > 0 && (
                        <Button
                            className={blockCollectionStyles.addButton}
                            disabled={disabled || self.hasMaximumReached}
                            icon="su-copy"
                            onClick={self.handlePasteButtonClick}
                            skin="secondary"
                            value={aboveBlockIndex + 1}
                        >
                            {pasteButtonText
                                ? pasteButtonText
                                : translate('sulu_admin.paste_blocks', {count: self.pasteableBlocks.length})
                            }
                        </Button>
                    )}
                </div>
            );
        };

        self.handleBlockToolbarCancel = action(() => {
            const {movable} = self.props;

            self.mode = movable ? 'sortable' : 'static';

            setAll(self.selectedBlocks, false);
        });

        self.handleClickSelectMultiple = action(() => {
            self.mode = 'selectable';
        });

        self.handleClickCollapseAll = action(() => {
            setAll(self.expandedBlocks, false);
        });

        self.handleClickExpandAll = action(() => {
            setAll(self.expandedBlocks, true);
        });

        self.handleBlockToolbarSelectAll = action(() => {
            setAll(self.selectedBlocks, true);
        });

        self.handleBlockToolbarUnselectAll = action(() => {
            setAll(self.selectedBlocks, false);
        });

        self.renderBlockToolbar = (isSticky: boolean) => {
            const {value} = self.props;
            const selectedBlocksCount = self.selectedBlocks.filter((element) => element).length;

            return (
                <BlockToolbar
                    actions={[
                        {
                            label: translate('sulu_admin.copy'),
                            icon: 'su-copy',
                            handleClick: self.handleCopySelectedBlocks,
                        },
                        {
                            label: translate('sulu_admin.duplicate'),
                            icon: 'su-duplicate',
                            handleClick: self.handleDuplicateSelectedBlocks,
                        },
                        {
                            label: translate('sulu_admin.cut'),
                            icon: 'su-scissors',
                            handleClick: self.handleCutSelectedBlocks,
                        },
                        {
                            label: translate('sulu_admin.delete'),
                            icon: 'su-trash-alt',
                            handleClick: self.handleRemoveSelectedBlocks,
                        },
                    ]}
                    allSelected={selectedBlocksCount === value.length}
                    mode={isSticky ? 'sticky' : 'static'}
                    onCancel={self.handleBlockToolbarCancel}
                    onSelectAll={self.handleBlockToolbarSelectAll}
                    onUnselectAll={self.handleBlockToolbarUnselectAll}
                    selectedCount={selectedBlocksCount}
                />
            );
        };

        self.renderBlockToolbarButton = () => {
            const allCollapsed = self.expandedBlocks.every((v) => !v);
            return (
                <div className={blockCollectionStyles.blockCollectionActionButtonContainer}>
                    <button
                        className={blockCollectionStyles.blockCollectionActionButton}
                        onClick={self.handleClickSelectMultiple}
                        type="button"
                    >
                        <Icon
                            aria-hidden={true}
                            className={blockCollectionStyles.blockCollectionActionButtonIcon}
                            name="su-check"
                        />
                        <span className={blockCollectionStyles.blockCollectionActionButtonText}>
                            {translate('sulu_admin.select_multiple_blocks')}
                        </span>
                    </button>
                    <button
                        className={blockCollectionStyles.blockCollectionActionButton}
                        onClick={allCollapsed ? self.handleClickExpandAll : self.handleClickCollapseAll}
                        type="button"
                    >
                        <Icon
                            aria-hidden={true}
                            className={blockCollectionStyles.blockCollectionActionButtonIcon}
                            name={allCollapsed ? 'su-expand-vertical' : 'su-collapse-vertical'}
                        />
                        <span className={blockCollectionStyles.blockCollectionActionButtonText}>
                            {allCollapsed
                                ? translate('sulu_admin.expand_all_blocks')
                                : translate('sulu_admin.collapse_all_blocks')
                            }
                        </span>
                    </button>
                </div>
            );
        };

        self.fillArraysDisposer = reaction(() => self.props.value.length, self.fillArrays, {fireImmediately: true});
        self.setPasteableBlocksDisposer = clipboard.observe(BLOCKS_CLIPBOARD_KEY, action((blocks: any) => {
            self.pasteableBlocks = blocks || [];
        }), true);

        if (self.props.movable === false) {
            self.mode = 'static';
        }

        // Ensure IDs are generated for initial value
        self.ensureBlockIds();
    },
    methods,
    statics: {
        idCounter: 0,
    },
});

decorate(BlockCollection, {
    blockActions: computed,
    expandedBlocks: observable,
    generatedBlockIds: observable,
    hasMaximumReached: computed,
    hasMinimumReached: computed,
    isFillingArrays: observable,
    isGeneratingIds: observable,
    mode: observable,
    pasteableBlocks: observable,
    selectedBlockIndexes: computed,
    selectedBlocks: observable,
});

export default BlockCollection;
