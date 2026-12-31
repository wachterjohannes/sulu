import React from 'react';
import {computed, decorate, reaction, toJS, when} from 'mobx';
import equals from 'fast-deep-equal';
import {extendable} from '../../../compat/extendable';
import SmartContentComponent, {smartContentConfigStore, SmartContentStore} from '../../SmartContent';
import {getRequiredOption} from '../../../services/optionValidator';
import resolveItemView from '../../../utils/resolveItemView';
import {getSchemaOption} from './schemaOptions';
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
    readonly resultToViewName: {[key: string]: string} | undefined,
    handleFilterCriteriaChange: (filterCriteria?: FilterCriteria | null | undefined) => void,
    handleItemClick: (itemId: string | number, item?: Record<string, any> | null | undefined) => void,
}

const SmartContent = extendable(function SmartContent(props: Props, self: SmartContentSelf) {
    const {
        disabled,
        label,
        schemaOptions,
    } = props;

    return (
        <SmartContentComponent
            categoryRootKey={getSchemaOption(schemaOptions, 'category_root', 'string')}
            defaultValue={self.defaultValue}
            disabled={!!disabled}
            fieldLabel={label}
            onItemClick={self.viewName && self.resultToView ? self.handleItemClick : undefined}
            presentations={self.presentations}
            store={self.smartContentStore}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleFilterCriteriaChange = (filterCriteria?: FilterCriteria | null | undefined) => {
            const {onChange, onFinish, value} = self.props;

            const currentValue = toJS(value);
            const newValue = toJS(filterCriteria);

            for (const criteria of [currentValue, newValue]) {
                criteria?.categories?.sort();
                criteria?.tags?.sort();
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

            const {resultToView, resultToViewName, viewName} = self;

            if (!router || !viewName || !resultToView) {
                return;
            }

            const {parameters, view} = resolveItemView(viewName, resultToView, resultToViewName, item!);

            router.navigate(view, parameters);
        };

        const {
            formInspector,
            onChange,
            schemaOptions = {},
            value,
        } = self.props;
        const excludeDuplicates = getSchemaOption(schemaOptions, 'exclude_duplicates', 'boolean') ?? false;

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
            const presentations = getSchemaOption(this.props.schemaOptions, 'present_as', 'array') || [];

            return presentations.map(({name, title}) => {
                if (!name || !title) {
                    throw new Error('Every presentation in the "present_as" option must contain a name and a title!');
                }

                return {
                    name: name.toString(),
                    value: title.toString(),
                };
            });
        },

        get provider(): string {
            return getRequiredOption(
                {provider: (this.props.schemaOptions?.provider || {value: 'pages'}).value},
                'provider',
                'string'
            );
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

        get resultToViewName(): {[key: string]: string} | undefined {
            return smartContentConfigStore.getConfig(this.provider).resultToViewName;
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
    resultToViewName: computed,
});

export default SmartContent;
