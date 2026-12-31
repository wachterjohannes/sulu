import React from 'react';
import {computed, decorate, isArrayLike, observable, reaction, toJS} from 'mobx';
import log from 'loglevel';
import jsonpointer from 'json-pointer';
import equals from 'fast-deep-equal';
import {extendable} from '../../../compat/extendable';
import ResourceSingleSelect from '../../../containers/ResourceSingleSelect';
import SingleAutoComplete from '../../../containers/SingleAutoComplete';
import SingleSelectionContainer from '../../../containers/SingleSelection';
import userStore from '../../../stores/userStore';
import {translate} from '../../../utils/Translator';
import FormInspector from '../FormInspector';
import SingleSelectionStore from '../../../stores/SingleSelectionStore';
import type {SchemaOption} from '../types';
import type {FieldTypeProps} from '../../../types';
import type {IObservableValue} from 'mobx';

type Value = (string | number) | null | undefined;
type Props = FieldTypeProps<Value>;

interface SingleSelectionSelf {
    requestOptions: {[key: string]: unknown},
    autoCompleteSelectionStore: SingleSelectionStore<string | number> | null | undefined,
    changeAutoCompleteSelectionDisposer: (() => any) | null | undefined,
    buildRequestOptions(
        requestParameters: Array<SchemaOption>,
        resourceStorePropertiesToRequest: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    handleAutoCompleteSelectionChange: (selectedItem?: Record<string, any> | null | undefined) => void,
    handleChange: (value: Value) => void,
    readonly value: Value,
    readonly type: string,
    readonly locale: IObservableValue<string>,
    readonly viewName: string,
    readonly resultToView: {[key: string]: string},
    handleItemClick: (itemId: Value, item?: Record<string, any> | null | undefined) => void,
    renderListOverlay(): React.JSX.Element,
    renderSingleSelect(): React.JSX.Element,
    renderAutoComplete(): React.JSX.Element,
}

const SingleSelection = extendable(function SingleSelection(props: Props, self: SingleSelectionSelf) {
    if (self.type === 'list_overlay') {
        return self.renderListOverlay();
    }

    if (self.type === 'single_select') {
        return self.renderSingleSelect();
    }

    if (self.type === 'auto_complete') {
        return self.renderAutoComplete();
    }

    throw new Error('The "' + self.type + '" type does not exist in the SingleSelection field type.');
}, {
    setup(self) {
        self.handleAutoCompleteSelectionChange = (selectedItem?: Record<string, any> | null | undefined) => {
            if (!self.autoCompleteSelectionStore) {
                throw new Error(
                    'The SelectionStore has not been initialized! This should not happen and is likely a bug.'
                );
            }

            if (self.autoCompleteSelectionStore.loading) {
                return;
            }

            if (self.value !== selectedItem?.id) {
                self.handleChange(selectedItem?.id);
            }
        };

        self.handleChange = (value: Value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };

        self.handleItemClick = (itemId: Value, item?: Record<string, any> | null | undefined) => {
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

        if (self.type !== 'list_overlay' && self.type !== 'single_select' && self.type !== 'auto_complete') {
            throw new Error(
                'The Selection field must either be declared as "list_overlay", "single_select" '
                + 'or as "auto_complete", received type was "' + self.type + '"!'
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

        if (self.type === 'auto_complete') {
            self.autoCompleteSelectionStore = new SingleSelectionStore(
                resourceKey,
                self.value,
                self.locale
            );

            self.changeAutoCompleteSelectionDisposer = reaction(
                () => self.autoCompleteSelectionStore?.item,
                self.handleAutoCompleteSelectionChange
            );
        }
    },
    methods: {
        requestOptions: undefined,

        componentWillUnmount() {
            if (this.changeAutoCompleteSelectionDisposer) {
                this.changeAutoCompleteSelectionDisposer();
            }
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

        get value(): Value {
            return this.props.value;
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

        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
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
                            detail_options: typeDetailOptions,
                            list_key: listKey,
                            display_properties: displayProperties,
                            empty_text: emptyText,
                            icon,
                            overlay_title: overlayTitle,
                        },
                    },
                },
                schemaOptions: {
                    form_options_to_list_options: {
                        value: unvalidatedFormOptionsToListOptions = [],
                    } = {},
                    item_disabled_condition: {
                        value: itemDisabledCondition,
                    } = {},
                    allow_deselect_for_disabled_items: {
                        value: allowDeselectForDisabledItems = true,
                    } = {},
                    types: {
                        value: types,
                    } = {},
                    templateKeys: {
                        value: templateKeys,
                    } = {},
                    groups: {
                        value: groups,
                    } = {},
                } = {},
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

            if (!isArrayLike(unvalidatedFormOptionsToListOptions)) {
                throw new Error('The "form_options_to_list_options" option has to be an array if defined!');
            }
            const formOptionsToListOptions = unvalidatedFormOptionsToListOptions;

            if (typeDetailOptions && typeof typeDetailOptions !== 'object') {
                throw new Error('The "detail_options" option has to be an array if defined!');
            }

            const formListOptions = formOptionsToListOptions.reduce<Record<string, unknown>>((
                currentOptions,
                formOption
            ) => {
                if (!formOption.name) {
                    throw new Error('All options set in "form_options_to_list_options" must define name!');
                }
                currentOptions[formOption.name] = formInspector.options[formOption.name];

                return currentOptions;
            }, {});

            const typeOptions: Record<string, unknown> = {};
            if (types) {
                typeOptions.types = types;
            }
            if (templateKeys) {
                typeOptions.templateKeys = templateKeys;
            }
            if (groups) {
                typeOptions.groups = groups;
            }

            const listOptions = {
                ...this.requestOptions,
                ...formListOptions,
                ...typeOptions,
            };

            const detailOptions = {
                ...this.requestOptions,
                ...typeDetailOptions,
            };

            return (
                <SingleSelectionContainer
                    adapter={adapter}
                    allowDeselectForDisabledItems={!!allowDeselectForDisabledItems}
                    detailOptions={detailOptions}
                    disabled={!!disabled}
                    disabledIds={resourceKey === formInspector.resourceKey && formInspector.id
                        ? [formInspector.id]
                        : []
                    }
                    displayProperties={displayProperties}
                    emptyText={translate(emptyText)}
                    icon={icon}
                    itemDisabledCondition={itemDisabledCondition}
                    listKey={listKey || resourceKey}
                    listOptions={listOptions}
                    locale={this.locale}
                    onChange={this.handleChange}
                    onItemClick={this.viewName && this.resultToView ? this.handleItemClick : undefined}
                    overlayTitle={translate(overlayTitle)}
                    resourceKey={resourceKey}
                    value={this.value}
                />
            );
        },

        renderSingleSelect() {
            const {
                disabled,
                fieldTypeOptions: {
                    resource_key: resourceKey,
                    types: {
                        single_select: {
                            display_property: displayProperty,
                            id_property: idProperty,
                            overlay_title: overlayTitle,
                        } = {},
                    },
                },
                schemaOptions: {
                    editable: {
                        value: editable,
                    } = {},
                } = {},
            } = this.props;

            if (typeof displayProperty !== 'string') {
                throw new Error('The "display_property" field-type option must be a string!');
            }

            if (typeof idProperty !== 'string') {
                throw new Error('The "id_property" field-type option must be a string!');
            }

            return (
                <ResourceSingleSelect
                    disabled={!!disabled}
                    displayProperty={displayProperty}
                    editable={!!editable}
                    idProperty={idProperty}
                    onChange={this.handleChange}
                    overlayTitle={translate(overlayTitle)}
                    resourceKey={resourceKey}
                    value={this.value}
                />
            );
        },

        renderAutoComplete() {
            const {
                disabled,
                dataPath,
                fieldTypeOptions,
                formInspector,
                schemaOptions: {
                    data_path_to_auto_complete: {
                        value: unvalidatedDataPathToAutoComplete = [],
                    } = {},
                },
            } = this.props;

            if (!fieldTypeOptions.types.auto_complete) {
                throw new Error(
                    'The single_selection field needs an "auto_complete" type if rendered as SingleAutoComplete'
                );
            }

            const {
                types: {
                    auto_complete: {
                        display_property: displayProperty,
                        search_properties: searchProperties,
                    },
                },
            } = fieldTypeOptions;

            if (!isArrayLike(unvalidatedDataPathToAutoComplete)) {
                throw new Error('The "data_path_to_auto_complete" schemaOption must be an array!');
            }
            const dataPathToAutoComplete = unvalidatedDataPathToAutoComplete;

            if (dataPathToAutoComplete.length > 0 ){
                // @deprecated
                log.warn(
                    'The "data_path_to_auto_complete" option is deprecated since version 2.2 and will be removed. ' +
                    'Use the "resource_store_properties_to_request" option instead.'
                );
            }

            const options = {
                ...dataPathToAutoComplete.reduce<Record<string, unknown>>((options, schemaEntry) => {
                    const {name, value} = schemaEntry;
                    if (typeof name !== 'string' || typeof value !== 'string') {
                        throw new Error(
                            'An entry of the "data_path_to_auto_complete" schemaOption must provide strings for ' +
                            'their name and value'
                        );
                    }

                    options[value] = formInspector.getValueByPath('/' + name);

                    return options;
                }, {}),
                ...this.requestOptions,
            };

            if (!this.autoCompleteSelectionStore) {
                throw new Error(
                    'The SelectionStore has not been initialized! This should not happen and is likely a bug.'
                );
            }

            return (
                <SingleAutoComplete
                    disabled={!!disabled}
                    displayProperty={displayProperty}
                    id={dataPath}
                    options={options}
                    searchProperties={searchProperties}
                    selectionStore={this.autoCompleteSelectionStore}
                />
            );
        },
    },
});

decorate(SingleSelection, {
    requestOptions: observable,
    value: computed,
    type: computed,
    locale: computed,
    viewName: computed,
    resultToView: computed,
});

export default SingleSelection;
