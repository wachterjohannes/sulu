import React from 'react';
import {computed, decorate, intercept, isArrayLike, observable, reaction, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import FormInspector from '../FormInspector';
import List from '../../../containers/List';
import ListStore from '../../../containers/List/stores/ListStore';
import MultiSelectionStore from '../../../stores/MultiSelectionStore';
import MultiAutoComplete from '../../../containers/MultiAutoComplete';
import {translate} from '../../../utils/Translator';
import MultiSelectionComponent from '../../MultiSelection';
import userStore from '../../../stores/userStore';
import selectionStyles from './selection.scss';
import type {FieldTypeProps} from '../../../types';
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
    readonly viewName: string,
    readonly resultToView: {[key: string]: string},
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
            const {router} = self.props;

            const {resultToView, viewName} = self;

            if (!router) {
                return;
            }

            router.navigate(
                viewName,
                Object.keys(resultToView).reduce<Record<string, unknown>>((parameters, resultPath) => {
                    parameters[resultToView[resultPath]] = jsonpointer.get(
                        item as Record<string, any>,
                        '/' + resultPath
                    );
                    return parameters;
                }, {})
            );
        };

        self.handleMultiSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            onChange(selectedIds);
            onFinish();
        };

        self.handleListSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            if (!self.listStore) {
                throw new Error(
                    'The ListStore has not been initialized! This should not happen and is likely a bug.'
                );
            }

            if (self.listStore.dataLoading || self.listStore.loading) {
                return;
            }

            if (!equals(toJS(self.value), toJS(selectedIds))) {
                onChange(selectedIds);
                onFinish();
            }
        };

        self.handleAutoCompleteSelectionChange = (selectedIds: Value) => {
            const {onChange, onFinish} = self.props;

            if (!self.autoCompleteSelectionStore) {
                throw new Error(
                    'The SelectionStore has not been initialized! This should not happen and is likely a bug.'
                );
            }

            if (self.autoCompleteSelectionStore.loading) {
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
            formInspector,
            schemaOptions: {
                request_parameters: {
                    value: unvalidatedRequestParameters = [],
                } = {},
                resource_store_properties_to_request: {
                    value: unvalidatedResourceStorePropertiesToRequest = [],
                } = {},
            },
        } = self.props;

        if (!resourceKey) {
            throw new Error('The selection field needs a "resource_key" option to work properly');
        }

        if (!isArrayLike(unvalidatedRequestParameters)) {
            throw new Error('The "request_parameters" schemaOption must be an array!');
        }
        const requestParameters = unvalidatedRequestParameters;

        if (!isArrayLike(unvalidatedResourceStorePropertiesToRequest)) {
            throw new Error('The "resource_store_properties_to_request" schemaOption must be an array!');
        }
        const resourceStorePropertiesToRequest = unvalidatedResourceStorePropertiesToRequest;

        self.requestOptions = self.buildRequestOptions(
            requestParameters,
            resourceStorePropertiesToRequest,
            formInspector
        );

        // update requestOptions observable if one of the "resource_store_properties_to_request" properties is changed
        formInspector.addFinishFieldHandler((dataPath) => {
            const observedDataPaths = resourceStorePropertiesToRequest.map((property) => {
                return typeof property.value === 'string' ? '/' + property.value : '/' + property.name;
            });

            if (observedDataPaths.includes(dataPath)) {
                const newRequestOptions = self.buildRequestOptions(
                    requestParameters,
                    resourceStorePropertiesToRequest,
                    formInspector
                );

                if (!equals(self.requestOptions, newRequestOptions)) {
                    self.requestOptions = newRequestOptions;
                }
            }
        });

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
                    const listStore = self.listStore;
                    if (!listStore) {
                        throw new Error('The ListStore has not been initialized! This is likely a bug.');
                    }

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
            if (this.changeListDisposer) {
                this.changeListDisposer();
            }

            if (this.changeAutoCompleteSelectionDisposer) {
                this.changeAutoCompleteSelectionDisposer();
            }

            if (this.changeListOptionsDisposer) {
                this.changeListOptionsDisposer();
            }

            if (this.changeLocaleDisposer) {
                this.changeLocaleDisposer();
            }

            if (this.listStore) {
                this.listStore.destroy();
            }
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

            return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
        },

        get type(): string {
            const defaultType = this.props.fieldTypeOptions.default_type;
            if (typeof defaultType !== 'string') {
                throw new Error('The "default_type" field-type option must be a string!');
            }

            const {schemaOptions} = this.props;

            const {
                type: {
                    value: type = defaultType,
                } = {},
            } = schemaOptions;

            if (typeof type !== 'string') {
                throw new Error('The "type" schema option must be a string!');
            }

            return type;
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

        buildRequestOptions(
            requestParameters: Array<SchemaOption>,
            resourceStorePropertiesToRequest: Array<SchemaOption>,
            formInspector: FormInspector
        ) {
            const requestOptions: Record<string, unknown> = {};

            requestParameters.forEach((parameter) => {
                requestOptions[parameter.name] = parameter.value;
            });

            resourceStorePropertiesToRequest.forEach((propertyToRequest) => {
                const {name: parameterName, value: propertyName} = propertyToRequest;
                const propertyPath = typeof propertyName === 'string' ? propertyName : parameterName;
                requestOptions[parameterName] = toJS(formInspector.getValueByPath('/' + propertyPath));
            });

            return requestOptions;
        },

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
                schemaOptions: {
                    types: {
                        value: types,
                    } = {},
                    templateKeys: {
                        value: templateKeys,
                    } = {},
                    groups: {
                        value: groups,
                    } = {},
                    item_disabled_condition: {
                        value: itemDisabledCondition,
                    } = {},
                    allow_deselect_for_disabled_items: {
                        value: allowDeselectForDisabledItems = true,
                    } = {},
                    sortable: {
                        value: sortable = true,
                    } = {},
                },
            } = this.props;

            if (types !== undefined && typeof types !== 'string') {
                throw new Error('The "types" schema option must be a string if given!');
            }

            if (templateKeys !== undefined && typeof templateKeys !== 'string') {
                throw new Error('The "templateKeys" schema option must be a string if given!');
            }

            if (groups !== undefined && typeof groups !== 'string') {
                throw new Error('The "groups" schema option must be a string if given!');
            }

            if (itemDisabledCondition !== undefined && typeof itemDisabledCondition !== 'string') {
                throw new Error('The "item_disabled_condition" schema option must be a string if given!');
            }

            if (allowDeselectForDisabledItems !== undefined && typeof allowDeselectForDisabledItems !== 'boolean') {
                throw new Error('The "allow_deselect_for_disabled_items" schema option must be a boolean if given!');
            }

            if (sortable !== undefined && typeof sortable !== 'boolean') {
                throw new Error('The "sortable" schema option must be a boolean if given!');
            }

            if (!adapter) {
                throw new Error('The selection field needs a "adapter" option to work properly');
            }

            const options = {...this.requestOptions};
            if (types) {
                options.types = types;
            }
            if (templateKeys) {
                options.templateKeys = templateKeys;
            }
            if (groups) {
                options.groups = groups;
            }

            return (
                <MultiSelectionComponent
                    adapter={adapter}
                    allowDeselectForDisabledItems={!!allowDeselectForDisabledItems}
                    disabled={!!disabled}
                    disabledIds={resourceKey === formInspector.resourceKey && formInspector.id
                        ? [formInspector.id]
                        : []
                    }
                    displayProperties={displayProperties}
                    icon={icon}
                    itemDisabledCondition={itemDisabledCondition}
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
            if (!this.autoCompleteSelectionStore) {
                throw new Error(
                    'The SelectionStore has not been initialized! This should not happen and is likely a bug.'
                );
            }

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
            if (!this.listStore) {
                throw new Error('The ListStore has not been initialized! This should not happen and is likely a bug.');
            }

            const {
                disabled,
                fieldTypeOptions: {
                    types: {
                        list: {
                            adapter,
                        },
                    },
                },
                schemaOptions: {
                    item_disabled_condition: {
                        value: itemDisabledCondition,
                    } = {},
                },
            } = this.props;

            if (!adapter) {
                throw new Error('The selection field needs a "adapter" option for the list type to work properly');
            }

            if (itemDisabledCondition !== undefined && typeof itemDisabledCondition !== 'string') {
                throw new Error('The "item_disabled_condition" schema option must be a string if given!');
            }

            return (
                <div className={selectionStyles.list}>
                    <List
                        adapters={[adapter]}
                        disabled={!!disabled}
                        itemDisabledCondition={itemDisabledCondition}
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
    value: computed,
    locale: computed,
    type: computed,
    autoCompleteIdProperty: computed,
    autoCompleteFilterParameter: computed,
    viewName: computed,
    resultToView: computed,
});

export default Selection;
