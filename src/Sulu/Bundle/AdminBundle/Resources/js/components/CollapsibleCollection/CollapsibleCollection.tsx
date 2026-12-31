import React from 'react';
import {action, comparer, computed, decorate, observable, reaction} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import {arrayMove, translate} from '../../utils';
import Button from '../Button';
import Icon from '../Icon';
import SortableCollapsibleList from './SortableCollapsibleList';
import collapsibleCollectionStyles from './collapsibleCollection.scss';
import type {ReactNode, Ref} from 'react';
import type {
    CollapsibleActionConfig,
    CollapsibleConfig,
    CollapsibleMode,
    RenderCollapsibleContentCallback,
} from './types';

type Props<T extends CollapsibleConfig> = {
    actions: Array<CollapsibleActionConfig>,
    addButtonText?: string | null | undefined,
    allExpanded: boolean,
    collapseAllText?: string | null | undefined,
    expandAllText?: string | null | undefined,
    movable: boolean,
    onAddClick?: () => void,
    onChange: (value: Array<T>) => void,
    onSortEnd?: (oldIndex: number, newIndex: number) => void,
    ref?: Ref<CollapsibleCollectionSelf<T>>,
    renderCollapsibleContent: RenderCollapsibleContentCallback<T>,
    toolbar?: ReactNode,
    value: Array<T>,
};

interface CollapsibleCollectionSelf<T extends CollapsibleConfig = any> {
    allExpandedDisposer?: () => void,
    /** Keyed by id, so a collapsible keeps its state when others before it are removed. */
    expandedCollapsibles: Map<string, boolean>,
    readonly expandedStates: Array<boolean>,
    getKey: (collapsible: T, index: number) => string,
    handleClickCollapseAll: () => void,
    handleClickExpandAll: () => void,
    handleCollapse: (index: number) => void,
    handleExpand: (index: number) => void,
    handleSortEnd: (indexes: {newIndex: number, oldIndex: number}) => void,
    readonly keys: Array<string>,
    keysDisposer?: () => void,
    mode: CollapsibleMode,
    props: Props<T>,
    renderToggleButton: () => ReactNode,
    setAllExpanded: (expanded: boolean) => void,
    syncExpandedCollapsibles: (keys: Array<string>) => void,
}

const methods: ThisType<CollapsibleCollectionSelf> & Record<string, any> = {
    componentWillUnmount() {
        this.keysDisposer?.();
        this.allExpandedDisposer?.();
    },

    // Collapsibles without an id fall back to their position.
    getKey(collapsible: CollapsibleConfig, index: number): string {
        return collapsible.id !== undefined ? 'id-' + String(collapsible.id) : 'index-' + index;
    },

    get keys(): Array<string> {
        return this.props.value.map((collapsible, index) => this.getKey(collapsible, index));
    },

    get expandedStates(): Array<boolean> {
        return this.keys.map((key) => this.expandedCollapsibles.get(key) || false);
    },
};

const CollapsibleCollection = extendableGeneric(function CollapsibleCollection<T extends CollapsibleConfig>(
    {actions, addButtonText, onAddClick, renderCollapsibleContent, toolbar, value}: Props<T>,
    ...[self]: Array<CollapsibleCollectionSelf<T>>
) {
    const showToggleButton = value.length > 1;

    return (
        <section className={collapsibleCollectionStyles.collapsibleCollection}>
            {(toolbar || showToggleButton) &&
                <div className={collapsibleCollectionStyles.collapsibleCollectionActionButtonContainer}>
                    {toolbar && <div className={collapsibleCollectionStyles.toolbar}>{toolbar}</div>}
                    {showToggleButton && self.renderToggleButton()}
                </div>
            }

            <div className={collapsibleCollectionStyles.spacer} />

            <SortableCollapsibleList
                actions={actions}
                expandedCollapsibles={self.expandedStates}
                mode={self.mode}
                onCollapse={self.handleCollapse}
                onExpand={self.handleExpand}
                onSortEnd={self.handleSortEnd}
                renderCollapsibleContent={renderCollapsibleContent}
                value={value}
            />
            {onAddClick &&
                <div className={collapsibleCollectionStyles.addButtonContainer}>
                    <Button icon="su-plus" onClick={onAddClick} skin="secondary">
                        {addButtonText ? addButtonText : translate('sulu_admin.add')}
                    </Button>
                </div>
            }
        </section>
    );
}, {
    defaultProps: {
        actions: [],
        allExpanded: false,
        movable: true,
        value: [],
    },
    setup(self: CollapsibleCollectionSelf) {
        self.expandedCollapsibles = observable.map();
        self.mode = 'sortable';

        self.syncExpandedCollapsibles = action((keys: Array<string>) => {
            const {expandedCollapsibles} = self;

            Array.from(expandedCollapsibles.keys())
                .filter((key) => !keys.includes(key))
                .forEach((key) => expandedCollapsibles.delete(key));

            keys.filter((key) => !expandedCollapsibles.has(key))
                .forEach((key) => expandedCollapsibles.set(key, self.props.allExpanded));
        });

        self.setAllExpanded = action((expanded: boolean) => {
            self.keys.forEach((key) => self.expandedCollapsibles.set(key, expanded));
        });

        self.handleCollapse = action((index: number) => {
            self.expandedCollapsibles.set(self.keys[index], false);
        });

        self.handleExpand = action((index: number) => {
            self.expandedCollapsibles.set(self.keys[index], true);
        });

        self.handleClickCollapseAll = () => {
            self.setAllExpanded(false);
        };

        self.handleClickExpandAll = () => {
            self.setAllExpanded(true);
        };

        self.handleSortEnd = action(({newIndex, oldIndex}: {newIndex: number, oldIndex: number}) => {
            const {onChange, onSortEnd, value} = self.props;

            const movedExpandedStates = arrayMove(self.expandedStates, oldIndex, newIndex);
            const movedValue = arrayMove(value, oldIndex, newIndex);

            movedValue.forEach((collapsible, index) => {
                self.expandedCollapsibles.set(self.getKey(collapsible, index), movedExpandedStates[index]);
            });
            onChange(movedValue);

            if (onSortEnd) {
                onSortEnd(oldIndex, newIndex);
            }
        });

        self.renderToggleButton = () => {
            const {collapseAllText, expandAllText} = self.props;
            const allCollapsed = self.expandedStates.every((expanded) => !expanded);

            return (
                <button
                    className={collapsibleCollectionStyles.collapsibleCollectionActionButton}
                    onClick={allCollapsed ? self.handleClickExpandAll : self.handleClickCollapseAll}
                    type="button"
                >
                    <Icon
                        aria-hidden={true}
                        className={collapsibleCollectionStyles.collapsibleCollectionActionButtonIcon}
                        name={allCollapsed ? 'su-expand-vertical' : 'su-collapse-vertical'}
                    />
                    <span className={collapsibleCollectionStyles.collapsibleCollectionActionButtonText}>
                        {allCollapsed
                            ? (expandAllText ? expandAllText : translate('sulu_admin.expand_all'))
                            : (collapseAllText ? collapseAllText : translate('sulu_admin.collapse_all'))
                        }
                    </span>
                </button>
            );
        };

        self.keysDisposer = reaction(() => self.keys, self.syncExpandedCollapsibles, {
            equals: comparer.structural,
            fireImmediately: true,
        });
        self.allExpandedDisposer = reaction(() => self.props.allExpanded, self.setAllExpanded);

        if (self.props.movable === false) {
            self.mode = 'static';
        }
    },
    methods,
});

decorate(CollapsibleCollection, {
    expandedStates: computed,
    keys: computed,
    mode: observable,
});

export default CollapsibleCollection;
