import React from 'react';
import {computed, decorate, observable, reaction} from 'mobx';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import ResourceSingleSelect from '../../../containers/ResourceSingleSelect';
import SingleAutoComplete from '../../../containers/SingleAutoComplete';
import SingleSelectionContainer from '../../../containers/SingleSelection';
import assertSet from '../../../services/assertSet';
import {assertOptionType, getRequiredOption} from '../../../services/optionValidator';
import {translate} from '../../../utils/Translator';
import SingleSelectionStore from '../../../stores/SingleSelectionStore';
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
import type FormInspector from '../FormInspector';
import type {SchemaOption} from '../types';
import type {FieldTypeProps} from '../../../types';
import type {IObservableValue} from 'mobx';

type Value = (string | number) | null | undefined;
type Props = FieldTypeProps<Value>;

interface SingleSelectionSelf {
    requestOptions: {[key: string]: unknown},
    itemDisabledConditionData: {[key: string]: unknown},
    autoCompleteSelectionStore: SingleSelectionStore<string | number> | null | undefined,
    changeAutoCompleteSelectionDisposer: (() => any) | null | undefined,
    buildRequestOptions(
        requestParameters: Array<SchemaOption>,
        resourceStorePropertiesToRequest: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    buildItemDisabledConditionData(
        resourceStorePropertiesToItemCondition: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    handleAutoCompleteSelectionChange: (selectedItem?: Record<string, any> | null | undefined) => void,
    handleChange: (value: Value) => void,
    readonly value: Value,
    readonly type: string,
    readonly locale: IObservableValue<string>,
    readonly viewName: string,
    readonly resultToView: {[key: string]: string},
    readonly resultToViewName: {[key: string]: string} | undefined,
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
            if (self.autoCompleteSelectionStore!.loading) {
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
            if (item) {
                navigateToItem(self, item);
            }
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
        } = self.props;

        if (!resourceKey) {
            throw new Error('The selection field needs a "resource_key" option to work properly');
        }

        initializeRequestOptions(self);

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

        itemDisabledConditionData: undefined,

        componentWillUnmount() {
            this.changeAutoCompleteSelectionDisposer?.();
        },

        buildRequestOptions,

        buildItemDisabledConditionData,

        get value(): Value {
            return this.props.value;
        },

        get type(): string {
            return getSelectionType(this.props);
        },

        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return getLocale(formInspector);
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
                            detail_options: typeDetailOptions,
                            list_key: listKey,
                            display_properties: displayProperties,
                            empty_text: emptyText,
                            icon,
                            overlay_title: overlayTitle,
                        },
                    },
                },
                schemaOptions,
            } = this.props;

            assertOptionType('detail_options', typeDetailOptions || undefined, 'object');

            const formListOptions: Record<string, unknown> = {};
            for (const {name} of getSchemaOption(schemaOptions, 'form_options_to_list_options', 'array') || []) {
                if (!name) {
                    throw new Error('All options set in "form_options_to_list_options" must define name!');
                }

                formListOptions[name] = formInspector.options[name];
            }

            const listOptions = {
                ...this.requestOptions,
                ...formListOptions,
                ...getListOptions(schemaOptions),
            };

            const detailOptions = {
                ...this.requestOptions,
                ...typeDetailOptions,
            };

            return (
                <SingleSelectionContainer
                    adapter={adapter}
                    allowDeselectForDisabledItems={
                        getSchemaOption(schemaOptions, 'allow_deselect_for_disabled_items', 'boolean') ?? true
                    }
                    detailOptions={detailOptions}
                    disabled={!!disabled}
                    disabledIds={resourceKey === formInspector.resourceKey && formInspector.id
                        ? [formInspector.id]
                        : []
                    }
                    displayProperties={displayProperties}
                    emptyText={translate(emptyText)}
                    icon={icon}
                    itemDisabledCondition={getSchemaOption(schemaOptions, 'item_disabled_condition', 'string')}
                    itemDisabledConditionData={this.itemDisabledConditionData}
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
                        single_select: options = {},
                    },
                },
                schemaOptions: {
                    editable: {
                        value: editable,
                    } = {},
                } = {},
            } = this.props;

            return (
                <ResourceSingleSelect
                    disabled={!!disabled}
                    displayProperty={getRequiredOption(options, 'display_property', 'string')}
                    editable={!!editable}
                    idProperty={getRequiredOption(options, 'id_property', 'string')}
                    onChange={this.handleChange}
                    overlayTitle={translate(options.overlay_title)}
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
                schemaOptions,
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

            const dataPathToAutoComplete = getSchemaOption(schemaOptions, 'data_path_to_auto_complete', 'array') || [];

            if (dataPathToAutoComplete.length > 0 ){
                // @deprecated
                log.warn(
                    'The "data_path_to_auto_complete" option is deprecated since version 2.2 and will be removed. ' +
                    'Use the "resource_store_properties_to_request" option instead.'
                );
            }

            assertSet(this.autoCompleteSelectionStore, 'autoCompleteSelectionStore');

            const dataPathOptions: Record<string, unknown> = {};
            for (const entry of dataPathToAutoComplete) {
                dataPathOptions[getRequiredOption(entry, 'value', 'string')] = formInspector.getValueByPath(
                    '/' + getRequiredOption(entry, 'name', 'string')
                );
            }

            return (
                <SingleAutoComplete
                    disabled={!!disabled}
                    displayProperty={displayProperty}
                    id={dataPath}
                    options={{...dataPathOptions, ...this.requestOptions}}
                    searchProperties={searchProperties}
                    selectionStore={this.autoCompleteSelectionStore}
                />
            );
        },
    },
});

decorate(SingleSelection, {
    requestOptions: observable,
    itemDisabledConditionData: observable.ref,
    value: computed,
    type: computed,
    locale: computed,
    viewName: computed,
    resultToView: computed,
    resultToViewName: computed,
});

export default SingleSelection;
