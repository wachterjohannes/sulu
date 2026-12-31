import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import {translate} from '../../../utils/Translator';
import CollapsibleCollection from '../../../components/CollapsibleCollection';
import Loader from '../../../components/Loader';
import Table from '../../../components/Table';
import Router from '../../../services/Router';
import MultiListOverlay from '../../MultiListOverlay';
import FormInspector from '../../Form/FormInspector';
import MultiSelectionStore from '../../../stores/MultiSelectionStore';
import AttributeGroupTable from '../AttributeGroupTable';
import attributeGroupTableStyles from '../AttributeGroupTable/attributeGroupTable.scss';
import AttributeFieldCell from './AttributeFieldCell';
import AttributeRemoveButton from './AttributeRemoveButton';
import type {IObservableValue} from 'mobx';
import type {ReactElement} from 'react';
import type {CollapsibleActionConfig} from '../../../components/CollapsibleCollection/types';
import type {Entry, FieldColumn, Group} from '../types';

type Props = {
    dataPath: string,
    disabled?: boolean,
    formInspector: FormInspector,
    listKey: string,
    locale: IObservableValue<string>,
    onChange: (value: Array<Entry>) => void,
    resourceKey: string,
    router: Router | null | undefined,
    schemaPath: string,
    value: Array<Entry> | null | undefined,
};

const MODES = [
    {name: 'shared', title: 'sulu_admin.attribute_mode_shared'},
    {name: 'variant_specific', title: 'sulu_admin.attribute_mode_variant_specific'},
    {name: 'overridable', title: 'sulu_admin.attribute_mode_overridable'},
];

// Built per render, because the option titles need the loaded translations.
const getColumns = (): Array<FieldColumn> => [
    {name: 'required', title: 'sulu_admin.attribute_required', type: 'checkbox'},
    {
        name: 'mode',
        schemaOptions: {
            values: {
                name: 'values',
                value: MODES.map(({name, title}) => ({name, title: translate(title)})),
            },
        },
        title: 'sulu_admin.attribute_mode',
        type: 'single_select',
    },
];

interface ProductFamilyAttributesSelf {
    readonly collapsibleActions: Array<CollapsibleActionConfig>,
    readonly groups: Array<Group>,
    handleAddClick: () => void,
    handleCollectionChange: () => void,
    handleEntryRemove: (id: string) => void,
    handleFieldChange: (id: string, name: string, value: unknown) => void,
    handleGroupRemove: (index: number) => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedItems: Array<Record<string, any>>) => void,
    readonly itemsById: Map<string, Record<string, any>>,
    overlayOpen: boolean,
    renderCollapsibleContent: (group: Group) => ReactElement,
    renderHeaderCells(): Array<ReactElement>,
    renderRowCells(entry: Entry, item: Record<string, any>): Array<ReactElement>,
    requestedIds: Set<string>,
    readonly selectedItems: Array<Record<string, any>>,
    selectionStore: MultiSelectionStore<string>,
    readonly value: Array<Entry>,
}

/**
 * @experimental We can not yet give BC Promise for this new container in Sulu 3.1.
 */
const ProductFamilyAttributes = extendable(function ProductFamilyAttributes(
    props: Props,
    self: ProductFamilyAttributesSelf
) {
    if (self.selectionStore.loading) {
        return <Loader />;
    }

    return (
        <Fragment>
            <CollapsibleCollection
                actions={self.collapsibleActions}
                addButtonText={translate('sulu_admin.choose_attributes')}
                movable={false}
                onAddClick={props.disabled ? undefined : self.handleAddClick}
                onChange={self.handleCollectionChange}
                renderCollapsibleContent={self.renderCollapsibleContent}
                value={self.groups}
            />
            <MultiListOverlay
                adapter="table"
                listKey={props.listKey}
                locale={props.locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                preSelectedItems={self.selectedItems}
                resourceKey={props.resourceKey}
                title={translate('sulu_admin.choose_attributes')}
            />
        </Fragment>
    );
}, {
    setup(self) {
        self.overlayOpen = false;

        self.handleAddClick = action(() => {
            self.overlayOpen = true;
        });

        self.handleOverlayClose = action(() => {
            self.overlayOpen = false;
        });

        self.handleOverlayConfirm = action((selectedItems: Array<Record<string, any>>) => {
            const existing: Record<string, Entry> = {};
            self.value.forEach((entry) => {
                existing[entry.id] = entry;
            });

            // The attributes list always returns group, groupName and position.
            self.requestedIds = new Set(selectedItems.map((item) => item.id));
            self.selectionStore.set(selectedItems);
            self.overlayOpen = false;

            self.props.onChange(selectedItems.map((item) => existing[item.id] || {
                id: item.id,
                required: false,
                mode: 'shared',
            }));
        });

        self.handleFieldChange = (id: string, name: string, value: unknown) => {
            self.props.onChange(self.value.map((entry) => entry.id === id ? {...entry, [name]: value} : entry));
        };

        self.handleEntryRemove = (id: string) => {
            self.props.onChange(self.value.filter((entry) => entry.id !== id));
        };

        self.handleGroupRemove = (index: number) => {
            const groupId = self.groups[index].id;

            self.props.onChange(self.value.filter((entry) => {
                const item = self.itemsById.get(entry.id);

                // An unresolved id belongs to no group and must survive a group delete.
                return !item || item.group !== groupId;
            }));
        };

        self.handleCollectionChange = () => {};

        self.renderCollapsibleContent = (group: Group) => {
            return (
                <AttributeGroupTable headerCells={self.renderHeaderCells()}>
                    {group.entries.map(({entry, item}) => (
                        <Table.Row id={entry.id} key={entry.id}>
                            {self.renderRowCells(entry, item)}
                        </Table.Row>
                    ))}
                </AttributeGroupTable>
            );
        };

        const ids = self.value.map((entry) => entry.id);

        self.requestedIds = new Set(ids);
        self.selectionStore = new MultiSelectionStore(self.props.resourceKey, ids, self.props.locale, 'ids');
    },
    methods: {
        componentDidUpdate() {
            const ids = this.value.map((entry) => entry.id);

            if (!ids.some((id) => !this.itemsById.has(id) && !this.requestedIds.has(id))) {
                return;
            }

            this.requestedIds = new Set(ids);
            this.selectionStore.loadItems(ids);
        },

        get value(): Array<Entry> {
            return this.props.value || [];
        },

        get itemsById(): Map<string, Record<string, any>> {
            return new Map(this.selectionStore.items.map((item) => [item.id, item]));
        },

        get selectedItems(): Array<Record<string, any>> {
            return this.value.map((entry) => this.itemsById.get(entry.id)).filter((item) => !!item);
        },

        get groups(): Array<Group> {
            const groups: Record<string, Group> = {};

            this.value.forEach((entry) => {
                const item = this.itemsById.get(entry.id);

                if (!item) {
                    return;
                }

                if (!groups[item.group]) {
                    groups[item.group] = {entries: [], id: item.group, title: item.groupName || ''};
                }

                groups[item.group].entries.push({entry, item});
            });

            return Object.keys(groups)
                .map((groupId) => {
                    const group = groups[groupId];

                    group.entries.sort((a, b) => (a.item.position || 0) - (b.item.position || 0));

                    return {
                        ...group,
                        subtitle: translate('sulu_admin.attribute_count', {count: group.entries.length}),
                    };
                })
                .sort((a, b) => a.title.localeCompare(b.title));
        },

        get collapsibleActions(): Array<CollapsibleActionConfig> {
            if (this.props.disabled) {
                return [];
            }

            return [{
                icon: 'su-trash-alt',
                label: translate('sulu_admin.delete'),
                onClick: this.handleGroupRemove,
            }];
        },

        renderHeaderCells(): Array<ReactElement> {
            const cells = [
                <Table.HeaderCell className={attributeGroupTableStyles.labelCell} key="label">
                    {translate('sulu_admin.attribute')}
                </Table.HeaderCell>,
                ...getColumns().map((column) => (
                    <Table.HeaderCell className={attributeGroupTableStyles.fieldCell} key={column.name}>
                        {translate(column.title)}
                    </Table.HeaderCell>
                )),
            ];

            // Table.Header clones every child unconditionally, so an omitted cell must never appear as
            // a false/null child; build the array instead.
            if (!this.props.disabled) {
                cells.push(<Table.HeaderCell className={attributeGroupTableStyles.removeCell} key="delete" />);
            }

            return cells;
        },

        renderRowCells(entry: Entry, item: Record<string, any>): Array<ReactElement> {
            const {dataPath, disabled, formInspector, router, schemaPath} = this.props;

            const cells = [
                <Table.Cell className={attributeGroupTableStyles.labelCell} key="label">{item.name}</Table.Cell>,
                ...getColumns().map((column) => (
                    <AttributeFieldCell
                        column={column}
                        dataPath={dataPath}
                        disabled={!!disabled}
                        entry={entry}
                        formInspector={formInspector}
                        key={column.name}
                        onChange={this.handleFieldChange}
                        router={router}
                        schemaPath={schemaPath}
                    />
                )),
            ];

            // Table.Row clones every child unconditionally, so an omitted cell must never appear as a
            // false/null child; build the array instead. AttributeRemoveButton is its own Table.Cell.
            if (!disabled) {
                cells.push(<AttributeRemoveButton id={entry.id} key="delete" onClick={this.handleEntryRemove} />);
            }

            return cells;
        },
    },
});

decorate(ProductFamilyAttributes, {
    collapsibleActions: computed,
    groups: computed,
    itemsById: computed,
    overlayOpen: observable,
    selectedItems: computed,
    value: computed,
});

export default ProductFamilyAttributes;
