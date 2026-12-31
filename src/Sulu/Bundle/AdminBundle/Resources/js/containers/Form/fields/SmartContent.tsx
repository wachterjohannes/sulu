import React from 'react';
import {computed, decorate, isArrayLike, reaction, toJS, when} from 'mobx';
import equals from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import {extendable} from '../../../compat/extendable';
import SmartContentComponent, {smartContentConfigStore, SmartContentStore} from '../../SmartContent';
import smartContentStorePool from './smartContentStorePool';
import type {FieldTypeProps} from '../../../types';
import type {FilterCriteria, Presentation} from '../../SmartContent/types';

type Props = FieldTypeProps<FilterCriteria | null | undefined>;

interface SmartContentSelf {
    smartContentStore: SmartContentStore,
    filterCriteriaChangeDisposer: () => unknown,
    readonly previousSmartContentStores: Array<SmartContentStore>,
    readonly presentations: Array<Presentation>,
    readonly provider: string,
    readonly value: FilterCriteria | null,
    readonly defaultValue: FilterCriteria,
    readonly viewName: string | undefined,
    readonly resultToView: {[key: string]: string} | undefined,
    handleFilterCriteriaChange: (filterCriteria?: FilterCriteria | null | undefined) => void,
    handleItemClick: (itemId: string | number, item?: Record<string, any> | null | undefined) => void,
}

const SmartContent = extendable(function SmartContent(props: Props, self: SmartContentSelf) {
    const {
        disabled,
        label,
        schemaOptions: {
            category_root: {
                value: categoryRootKey,
            } = {},
        } = {},
    } = props;

    if (categoryRootKey !== undefined && typeof categoryRootKey !== 'string') {
        throw new Error('The "category_root" schemaOption must a string if set!');
    }

    return (
        <SmartContentComponent
            categoryRootKey={categoryRootKey}
            defaultValue={self.defaultValue}
            disabled={!!disabled}
            fieldLabel={label}
            onItemClick={self.viewName && self.resultToView ? self.handleItemClick : undefined}
            presentations={self.presentations}
            store={self.smartContentStore}
        />
    );
}, {
    setup(self) {
        self.handleFilterCriteriaChange = (filterCriteria?: FilterCriteria | null | undefined) => {
            const {onChange, onFinish, value} = self.props;

            const currentValue = toJS(value);
            const newValue = toJS(filterCriteria);

            if (currentValue) {
                if (currentValue.categories) {
                    currentValue.categories.sort();
                }

                if (currentValue.tags) {
                    currentValue.tags.sort();
                }
            }

            if (newValue) {
                if (newValue.categories) {
                    newValue.categories.sort();
                }

                if (newValue.tags) {
                    newValue.tags.sort();
                }
            }

            if (self.smartContentStore.loading || equals(currentValue, newValue)) {
                return;
            }

            onChange(filterCriteria);
            onFinish();

            smartContentStorePool.updateExcludedIds();
        };

        self.handleItemClick = (itemId: string | number, item?: Record<string, any> | null | undefined) => {
            const {router} = self.props;

            const {resultToView, viewName} = self;

            if (!router || !viewName || !resultToView) {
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

        const {
            formInspector,
            onChange,
            schemaOptions = {},
            value,
        } = self.props;
        const {
            exclude_duplicates: {
                value: excludeDuplicates = false,
            } = {},
        } = schemaOptions;

        if (typeof excludeDuplicates !== 'boolean') {
            throw new Error('The "exclude_duplicates" schemaOption must be a boolean if set!');
        }

        const {datasourceResourceKey} = smartContentConfigStore.getConfig(self.provider);

        if (value === undefined) {
            onChange(self.value, {isDefaultValue: true});
        }

        self.smartContentStore = new SmartContentStore(
            self.provider,
            self.value,
            formInspector.locale,
            datasourceResourceKey,
            formInspector.resourceKey === self.provider ? formInspector.id : undefined,
            schemaOptions,
            formInspector.metadataOptions?.webspace
        );

        smartContentStorePool.add(self.smartContentStore, excludeDuplicates);

        self.filterCriteriaChangeDisposer = reaction(
            () => toJS(self.smartContentStore.filterCriteria),
            (value): void => self.handleFilterCriteriaChange(value)
        );

        if (!excludeDuplicates || self.previousSmartContentStores.length === 0) {
            self.smartContentStore.start();
        } else {
            // If duplicates are excluded wait with loading the smart content until all previous ones have been loaded
            // Otherwise it is not known which ids to exclude for the initial request and has to be done a second time
            when(
                () => self.previousSmartContentStores.every((store) => !store.itemsLoading),
                (): void => {
                    smartContentStorePool.updateExcludedIds();
                    self.smartContentStore.start();
                }
            );
        }
    },
    methods: {
        get previousSmartContentStores(): Array<SmartContentStore> {
            return smartContentStorePool.findPreviousStores(this.smartContentStore);
        },

        get presentations(): Array<Presentation> {
            const {
                schemaOptions: {
                    present_as: {
                        value: schemaPresentations = [],
                    } = {},
                } = {},
            } = this.props;

            if (!isArrayLike(schemaPresentations)) {
                throw new Error(
                    'The "present_as" schemaOption must be an array, but received ' + typeof schemaPresentations + '!'
                );
            }

            return schemaPresentations.map((presentation) => {
                const {name, title} = presentation;

                if (!name) {
                    throw new Error('Every presentation in the "present_as" schema Option must contain a name');
                }

                if (!title) {
                    throw new Error('Every presentation in the "present_as" schema Option must contain a title');
                }

                return {
                    name: name.toString(),
                    value: title.toString(),
                };
            });
        },

        get provider(): string {
            const {
                schemaOptions: {
                    provider: {
                        value: provider,
                    } = {value: 'pages'},
                } = {},
            } = this.props;

            if (typeof provider !== 'string') {
                throw new Error('The "provider" schemaOption must be a string, but received ' + typeof provider + '!');
            }

            return provider;
        },

        get value(): FilterCriteria | null {
            const {value} = this.props;

            return value !== undefined
                ? value
                : this.defaultValue;
        },

        get defaultValue(): FilterCriteria {
            return smartContentConfigStore.getDefaultValue(
                this.provider,
                this.presentations
            );
        },

        get viewName(): string | undefined {
            return smartContentConfigStore.getConfig(this.provider).view;
        },

        get resultToView(): {[key: string]: string} | undefined {
            return smartContentConfigStore.getConfig(this.provider).resultToView;
        },

        componentWillUnmount() {
            smartContentStorePool.remove(this.smartContentStore);
            this.smartContentStore.destroy();
            this.filterCriteriaChangeDisposer();
        },
    },
});

decorate(SmartContent, {
    previousSmartContentStores: computed,
    presentations: computed,
    provider: computed,
    value: computed,
    defaultValue: computed,
    viewName: computed,
    resultToView: computed,
});

export default SmartContent;
