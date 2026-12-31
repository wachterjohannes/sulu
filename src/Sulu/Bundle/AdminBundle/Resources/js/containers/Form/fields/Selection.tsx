import React from 'react';
import {computed, decorate, intercept, isArrayLike, observable, reaction, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import List from '../../../containers/List';
import ListStore from '../../../containers/List/stores/ListStore';
import MultiSelectionStore from '../../../stores/MultiSelectionStore';
import MultiAutoComplete from '../../../containers/MultiAutoComplete';
import {translate} from '../../../utils/Translator';
import MultiSelectionComponent from '../../MultiSelection';
import assertSet from '../../../services/assertSet';
import {getSchemaOption} from './schemaOptions';
import {
    buildItemDisabledConditionData,
    buildRequestOptions,
    getListOptions,
    getLocale,
    getSelectionType,
    initializeRequestOptions,
    navigateToItem,
} from './selectionOptions';
import selectionStyles from './selection.scss';
import type {FieldTypeProps} from '../../../types';
import type FormInspector from '../FormInspector';
import type {SchemaOption} from '../types';
import type {IObservableValue} from 'mobx';

type Value = Array<string | number>;
type Props = FieldTypeProps<Value>;

const USER_SETTINGS_KEY = 'selection';

interface SelectionSelf {
    listStore: ListStore | null | undefined,
    autoCompleteSelectionStore: MultiSelectionStore<string | number> | null | undefined,
    changeListDisposer: (() => any) | null | undefined,
    changeAutoCompleteSelectionDisposer: (() => any) | null | undefined,
    changeListOptionsDisposer: (() => any) | null | undefined,
    changeLocaleDisposer: (() => any) | null | undefined,
    requestOptions: {[key: string]: unknown},
    itemDisabledConditionData: {[key: string]: unknown},
    readonly value: Value | null | undefined,
    readonly locale: IObservableValue<string>,
    readonly type: string,
    readonly autoCompleteIdProperty: string,
    readonly autoCompleteFilterParameter: string,
    buildRequestOptions(
        requestParameters: Array<SchemaOption>,
        resourceStorePropertiesToRequest: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    buildItemDisabledConditionData(
        resourceStorePropertiesToItemCondition: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    readonly viewName: string,
    readonly resultToView: {[key: string]: string},
    readonly resultToViewName: {[key: string]: string} | undefined,
    handleItemClick: (itemId: string | number, item?: Record<string, any> | null | undefined) => void,
    renderListOverlay(): React.JSX.Element,
    handleMultiSelectionChange: (selectedIds: Value) => void,
    renderAutoComplete(): React.JSX.Element,
    renderList(): React.JSX.Element,
    handleListSelectionChange: (selectedIds: Value) => void,
    handleAutoCompleteSelectionChange: (selectedIds: Value) => void,
}

const Selection = extendable(function Selection(props: Props, self: SelectionSelf) {
    if (self.type === 'list_overlay') {
        return self.renderListOverlay();
    }

    if (self.type === 'auto_complete') {
        return self.renderAutoComplete();
    }

    if (self.type === 'list') {
        return self.renderList();
    }

    throw new Error('The "' + self.type + '" type does not exist in the Selection field type.');
}, {
    setup(self) {
        self.handleItemClick = (itemId: string | number, item?: Record<string, any> | null | undefined) => {
            navigateToItem(self, item!);
        };

        self.handleMultiSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            onChange(selectedIds);
            onFinish();
        };

        self.handleListSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            if (self.listStore!.dataLoading || self.listStore!.loading) {
                return;
            }

            if (!equals(toJS(self.value), toJS(selectedIds))) {
                onChange(selectedIds);
                onFinish();
            }
        };

        self.handleAutoCompleteSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            if (self.autoCompleteSelectionStore!.loading) {
                return;
            }

            if (!equals(toJS(self.value) || [], toJS(selectedIds))) {
                onChange(selectedIds);
                onFinish();
            }
        };

        if (self.type !== 'list_overlay' && self.type !== 'list' && self.type !== 'auto_complete') {
            throw new Error(
                'The Selection field must either be declared as "overlay", "list" or as "auto_complete", '
                + 'received type was "' + self.type + '"!'
            );
        }

        const {
            fieldTypeOptions: {
                resource_key: resourceKey,
            },
        } = self.props;

        if (!resourceKey) {
            throw new Error('The selection field needs a "resource_key" option to work properly');
        }

        initializeRequestOptions(self);

        if (self.type === 'list') {
            const {
                fieldTypeOptions: {
                    types: {
                        list: {
                            list_key: listKey,
                        },
                    },
                },
            } = self.props;

            self.listStore = new ListStore(
                resourceKey,
                listKey || resourceKey,
                USER_SETTINGS_KEY,
                {locale: self.locale, page: observable.box()},
                self.requestOptions,
                undefined,
                self.value
            );

            self.changeListDisposer = reaction(
                () => (self.listStore ? self.listStore.selectionIds : []),
                self.handleListSelectionChange
            );

            self.changeListOptionsDisposer = reaction(
                () => self.requestOptions,
                (requestOptions) => {
                    const listStore = self.listStore!;

                    // reset liststore to reload whole tree instead of children of current active item
                    listStore.reset();
                    // set selected items as initialSelectionIds to expand them in case of a tree
                    listStore.initialSelectionIds = listStore.selectionIds;
                    listStore.options = {...listStore.options, ...requestOptions};
                }
            );

            self.changeLocaleDisposer = intercept(self.locale, (change) => {
                if (self.listStore) {
                    self.listStore.sendRequestDisposer();
                }

                return change;
            });
        } else if (self.type === 'auto_complete') {
            self.autoCompleteSelectionStore = new MultiSelectionStore(
                resourceKey,
                self.value || [],
                self.locale,
                self.autoCompleteFilterParameter
            );

            self.changeAutoCompleteSelectionDisposer = reaction(
                () => self.autoCompleteSelectionStore
                    ? self.autoCompleteSelectionStore.items.map((item) => item[self.autoCompleteIdProperty])
                    : [],
                self.handleAutoCompleteSelectionChange
            );
        }
    },
    methods: {
        requestOptions: undefined,

        itemDisabledConditionData: undefined,

        componentDidUpdate() {
            if (
                this.type === 'auto_complete'
                && this.autoCompleteSelectionStore
                && !equals(
                    this.autoCompleteSelectionStore.items.map((item) => item[this.autoCompleteIdProperty]),
                    toJS(this.value)
                )
            ) {
                this.autoCompleteSelectionStore.loadItems(this.value);
            }
        },

        componentWillUnmount() {
            this.changeListDisposer?.();
            this.changeAutoCompleteSelectionDisposer?.();
            this.changeListOptionsDisposer?.();
            this.changeLocaleDisposer?.();
            this.listStore?.destroy();
        },

        get value(): Value | null | undefined {
            const {value, dataPath} = this.props;

            if (value && isArrayLike(value) && value.length > 0 && typeof value[0] === 'object') {
                log.warn(
                    'The "Selection" field with the path "' + dataPath + '" expects an array of ids as value but '
                    + 'received an array of objects instead. Is it possible that your API returns an array serialized '
                    + 'objects?'
                    + '\n\nThe Sulu form view expects that your API returns the data in the same format as it is sent '
                    + 'to the server when submitting the form. '
                    + '\nSulu will try to extract the ids from the given array of objects heuristically. '
                    + 'This decreases performance and might lead to errors or other unexpected behaviour.'
                );

                return (value as Array<any>).map((item) => item && typeof item === 'object' ? item.id : item);
            }

            return value;
        },

        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return getLocale(formInspector);
        },

        get type(): string {
            return getSelectionType(this.props);
        },

        get autoCompleteIdProperty(): string {
            const {
                fieldTypeOptions: {
                    types: {
                        auto_complete: {
                            id_property: idProperty,
                        },
                    },
                },
            } = this.props;

            return idProperty;
        },

        get autoCompleteFilterParameter(): string {
            const {
                fieldTypeOptions: {
                    types: {
                        auto_complete: {
                            filter_parameter: filterParameter,
                        },
                    },
                },
            } = this.props;

            return filterParameter;
        },

        buildRequestOptions,

        buildItemDisabledConditionData,

        get viewName(): string {
            const {
                fieldTypeOptions: {
                    view: {
                        name,
                    } = {},
                },
            } = this.props;

            return name;
        },

        get resultToView(): {[key: string]: string} {
            const {
                fieldTypeOptions: {
                    view: {
                        result_to_view: resultToView,
                    } = {},
                },
            } = this.props;

            return resultToView;
        },

        get resultToViewName(): {[key: string]: string} | undefined {
            const {
                fieldTypeOptions: {
                    view: {
                        result_to_view_name: resultToViewName,
                    } = {},
                },
            } = this.props;

            return resultToViewName;
        },

        renderListOverlay() {
            const {
                disabled,
                formInspector,
                fieldTypeOptions: {
                    resource_key: resourceKey,
                    types: {
                        list_overlay: {
                            adapter,
                            list_key: listKey,
                            display_properties: displayProperties,
                            icon,
                            label,
                            overlay_title: overlayTitle,
                        },
                    },
                },
                schemaOptions,
            } = this.props;

            const options = {...this.requestOptions, ...getListOptions(schemaOptions)};
            const itemDisabledCondition = getSchemaOption(schemaOptions, 'item_disabled_condition', 'string');
            const allowDeselectForDisabledItems = getSchemaOption(
                schemaOptions,
                'allow_deselect_for_disabled_items',
                'boolean'
            ) ?? true;
            const sortable = getSchemaOption(schemaOptions, 'sortable', 'boolean') ?? true;

            if (!adapter) {
                throw new Error('The selection field needs a "adapter" option to work properly');
            }

            return (
                <MultiSelectionComponent
                    adapter={adapter}
                    allowDeselectForDisabledItems={allowDeselectForDisabledItems}
                    disabled={!!disabled}
                    disabledIds={resourceKey === formInspector.resourceKey && formInspector.id
                        ? [formInspector.id]
                        : []
                    }
                    displayProperties={displayProperties}
                    icon={icon}
                    itemDisabledCondition={itemDisabledCondition}
                    itemDisabledConditionData={this.itemDisabledConditionData}
                    label={translate(label, {count: this.value ? this.value.length : 0})}
                    listKey={listKey || resourceKey}
                    locale={this.locale}
                    onChange={this.handleMultiSelectionChange}
                    onItemClick={this.viewName && this.resultToView ? this.handleItemClick : undefined}
                    options={options}
                    overlayTitle={translate(overlayTitle)}
                    resourceKey={resourceKey}
                    sortable={sortable}
                    value={this.value || []}
                />
            );
        },

        renderAutoComplete() {
            assertSet(this.autoCompleteSelectionStore, 'autoCompleteSelectionStore');

            const {
                dataPath,
                disabled,
                fieldTypeOptions: {
                    types: {
                        auto_complete: {
                            allow_add: allowAdd,
                            display_property: displayProperty,
                            search_properties: searchProperties,
                        },
                    },
                },
            } = this.props;

            if (!displayProperty) {
                throw new Error('The selection field needs a "display_property" option to work properly!');
            }

            if (!searchProperties) {
                throw new Error('The selection field needs a "search_properties" option to work properly!');
            }

            return (
                <MultiAutoComplete
                    allowAdd={allowAdd}
                    disabled={!!disabled}
                    displayProperty={displayProperty}
                    id={dataPath}
                    idProperty={this.autoCompleteIdProperty}
                    options={this.requestOptions}
                    searchProperties={searchProperties}
                    selectionStore={this.autoCompleteSelectionStore}
                />
            );
        },

        renderList() {
            assertSet(this.listStore, 'listStore');

            const {
                disabled,
                fieldTypeOptions: {
                    types: {
                        list: {
                            adapter,
                        },
                    },
                },
                schemaOptions,
            } = this.props;

            if (!adapter) {
                throw new Error('The selection field needs a "adapter" option for the list type to work properly');
            }

            return (
                <div className={selectionStyles.list}>
                    <List
                        adapters={[adapter]}
                        disabled={!!disabled}
                        itemDisabledCondition={getSchemaOption(schemaOptions, 'item_disabled_condition', 'string')}
                        itemDisabledConditionData={this.itemDisabledConditionData}
                        paginated={false}
                        searchable={false}
                        showColumnOptions={false}
                        store={this.listStore}
                    />
                </div>
            );
        },
    },
});

decorate(Selection, {
    requestOptions: observable,
    itemDisabledConditionData: observable.ref,
    value: computed,
    locale: computed,
    type: computed,
    autoCompleteIdProperty: computed,
    autoCompleteFilterParameter: computed,
    viewName: computed,
    resultToView: computed,
    resultToViewName: computed,
});

export default Selection;
