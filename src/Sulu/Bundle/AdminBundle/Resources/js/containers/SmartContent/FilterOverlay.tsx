import React, {Fragment} from 'react';
import {action, autorun, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Button from '../../components/Button';
import Toggler from '../../components/Toggler';
import Number from '../../components/Number';
import SingleSelect from '../../components/SingleSelect';
import Overlay from '../../components/Overlay';
import MultiListOverlay from '../../containers/MultiListOverlay';
import SingleListOverlay from '../../containers/SingleListOverlay';
import MultiAutoComplete from '../../containers/MultiAutoComplete';
import MultiSelectionStore from '../../stores/MultiSelectionStore';
import {translate} from '../../utils/Translator';
import MultiSelect from '../../components/MultiSelect';
import SmartContentStore from './stores/SmartContentStore';
import filterOverlayStyles from './filterOverlay.scss';
import type {Conjunction, FilterCriteria, Sorting, SortOrder, Type} from './types';

type Props = {
    categoryRootKey: string | null | undefined,
    dataSourceAdapter: string | null | undefined,
    dataSourceListKey: string | null | undefined,
    dataSourceResourceKey: string | null | undefined,
    defaultValue: FilterCriteria,
    onClose: () => void,
    open: boolean,
    presentations: {[key: string]: string},
    sections: Array<string>,
    smartContentStore: SmartContentStore,
    sortings: Array<Sorting>,
    title: string,
    types: Array<Type>,
};

interface FilterOverlaySelf {
    dataSource: Record<string, any> | null | undefined,
    includeSubElements: boolean | null | undefined,
    categories: Array<Record<string, any>> | null | undefined,
    categoryOperator: Conjunction | null | undefined,
    tags: Array<string | number> | null | undefined,
    tagOperator: Conjunction | null | undefined,
    types: Array<string> | null | undefined,
    audienceTargeting: boolean | null | undefined,
    sortBy: string | null | undefined,
    sortOrder: SortOrder | null | undefined,
    limit: number | null | undefined,
    presentation: string | null | undefined,
    showDataSourceDialog: boolean,
    showCategoryDialog: boolean,
    updateFilterCriteriaDisposer: () => void,
    tagSelectionStore: MultiSelectionStore<string | number>,
    tagSelectionStoreDisposer: () => void,
    updateFilterCriteria: (smartContentStore: SmartContentStore) => void,
    handleConfirm: () => void,
    resetFilterCriteria: () => void,
    handleConfirmDataSourceDialog: (dataSource: Record<string, any>) => void,
    handleDataSourceButtonClick: () => void,
    handleCloseDataSourceDialog: () => void,
    handleCategoryButtonClick: () => void,
    handleCloseCategoryDialog: () => void,
    handleIncludeSubElementsChange: (includeSubElementsChange: boolean) => void,
    handleConfirmCategoryDialog: (categories: Array<Record<string, any>>) => void,
    handleCategoryOperatorChange: (categoryOperator: string | number) => void,
    handleTagOperatorChange: (tagOperator: string | number) => void,
    handleTypesChange: (type: Array<string>) => void,
    handleAudienceTargetingChange: (audienceTargeting: boolean) => void,
    handleSortByChange: (sortBy: string | number) => void,
    handleSortOrderChange: (sortOrder: string | number) => void,
    handlePresentationChange: (presentation: string | number) => void,
    handleLimitChange: (limit?: number | null | undefined) => void,
}

const FilterOverlay = extendable(function FilterOverlay(props: Props, self: FilterOverlaySelf) {
    const {
        categoryRootKey,
        dataSourceAdapter,
        dataSourceListKey,
        dataSourceResourceKey,
        onClose,
        open,
        presentations,
        sections,
        smartContentStore,
        sortings,
        title,
        types,
    } = props;

    return (
        <Fragment>
            <Overlay
                actions={[
                    {
                        title: translate('sulu_admin.reset'),
                        onClick: self.resetFilterCriteria,
                    },
                ]}
                confirmText={translate('sulu_admin.confirm')}
                onClose={onClose}
                onConfirm={self.handleConfirm}
                open={open}
                size="small"
                title={title}
            >
                <div className={filterOverlayStyles.content}>
                    {sections.includes('datasource') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.data_source')}</h3>
                            <div className={filterOverlayStyles.source}>
                                <Button
                                    className={filterOverlayStyles.sourceButton}
                                    onClick={self.handleDataSourceButtonClick}
                                >
                                    {translate('sulu_admin.choose_data_source')}
                                </Button>
                                <Toggler
                                    checked={self.includeSubElements || false}
                                    onChange={self.handleIncludeSubElementsChange}
                                >
                                    {translate('sulu_admin.include_sub_elements')}
                                </Toggler>
                            </div>
                            <label className={filterOverlayStyles.description}>
                                {/* TODO do not hardcode "title" */}
                                {translate('sulu_admin.data_source')}: {self.dataSource && self.dataSource.title}
                            </label>
                        </section>
                    }

                    {sections.includes('categories') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.filter_by_categories')}</h3>
                            <div className={filterOverlayStyles.categories}>
                                <Button onClick={self.handleCategoryButtonClick}>
                                    {translate('sulu_admin.choose_categories')}
                                </Button>
                                <div className={filterOverlayStyles.categoriesSelect}>
                                    <SingleSelect
                                        onChange={self.handleCategoryOperatorChange}
                                        value={self.categoryOperator}
                                    >
                                        <SingleSelect.Option value="or">
                                            {translate('sulu_admin.any_category_description')}
                                        </SingleSelect.Option>
                                        <SingleSelect.Option value="and">
                                            {translate('sulu_admin.all_categories_description')}
                                        </SingleSelect.Option>
                                    </SingleSelect>
                                </div>
                            </div>
                            <label className={filterOverlayStyles.description}>
                                {translate('sulu_category.categories')}: {self.categories &&
                                    self.categories.map((category) => category.name).join(', ')
                                }
                            </label>
                        </section>
                    }

                    {sections.includes('tags') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.filter_by_tags')}</h3>
                            <div className={filterOverlayStyles.tags}>
                                <div className={filterOverlayStyles.tagsAutoComplete}>
                                    <MultiAutoComplete
                                        displayProperty="name"
                                        idProperty="id"
                                        searchProperties={['name']}
                                        selectionStore={self.tagSelectionStore}
                                    />
                                </div>
                                <div className={filterOverlayStyles.tagsSelect}>
                                    <SingleSelect onChange={self.handleTagOperatorChange} value={self.tagOperator}>
                                        <SingleSelect.Option value="or">
                                            {translate('sulu_admin.any_tag_description')}
                                        </SingleSelect.Option>
                                        <SingleSelect.Option value="and">
                                            {translate('sulu_admin.all_tags_description')}
                                        </SingleSelect.Option>
                                    </SingleSelect>
                                </div>
                            </div>
                        </section>
                    }

                    {sections.includes('types') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.filter_by_types')}</h3>
                            <div className={filterOverlayStyles.types}>
                                <MultiSelect
                                    allSelectedText={translate('sulu_admin.all_types')}
                                    noneSelectedText={translate('sulu_admin.no_types')}
                                    onChange={self.handleTypesChange}
                                    values={self.types || []}
                                >
                                    {types.map((type) => (
                                        <MultiSelect.Option key={type.value} value={type.value}>
                                            {type.name}
                                        </MultiSelect.Option>
                                    ))}
                                </MultiSelect>
                            </div>
                        </section>
                    }

                    {sections.includes('audienceTargeting') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.target_groups')}</h3>
                            <Toggler
                                checked={self.audienceTargeting || false}
                                onChange={self.handleAudienceTargetingChange}
                            >
                                {translate('sulu_admin.use_target_groups')}
                            </Toggler>
                        </section>
                    }

                    {sections.includes('sorting') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.sort_by')}</h3>
                            <div className={filterOverlayStyles.sorting}>
                                <div className={filterOverlayStyles.sortColumn}>
                                    <SingleSelect onChange={self.handleSortByChange} value={self.sortBy}>
                                        {sortings.map((sorting, index) => (
                                            <SingleSelect.Option key={index} value={sorting.name}>
                                                {translate(sorting.value)}
                                            </SingleSelect.Option>
                                        ))}
                                    </SingleSelect>
                                </div>
                                <div className={filterOverlayStyles.sortOrder}>
                                    <SingleSelect onChange={self.handleSortOrderChange} value={self.sortOrder}>
                                        <SingleSelect.Option value="asc">
                                            {translate('sulu_admin.ascending')}
                                        </SingleSelect.Option>
                                        <SingleSelect.Option value="desc">
                                            {translate('sulu_admin.descending')}
                                        </SingleSelect.Option>
                                    </SingleSelect>
                                </div>
                            </div>
                        </section>
                    }

                    {sections.includes('presentation') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.present_as')}</h3>
                            <div className={filterOverlayStyles.presentation}>
                                <SingleSelect onChange={self.handlePresentationChange} value={self.presentation}>
                                    {Object.keys(presentations).map((presentationKey) => (
                                        <SingleSelect.Option key={presentationKey} value={presentationKey}>
                                            {presentations[presentationKey]}
                                        </SingleSelect.Option>
                                    ))}
                                </SingleSelect>
                            </div>
                        </section>
                    }

                    {sections.includes('limit') &&
                        <section className={filterOverlayStyles.section}>
                            <h3>{translate('sulu_admin.limit_result_to')}</h3>
                            <div className={filterOverlayStyles.limit}>
                                <Number onChange={self.handleLimitChange} value={self.limit} />
                            </div>
                        </section>
                    }
                </div>
            </Overlay>
            {!smartContentStore.loading && dataSourceAdapter && dataSourceResourceKey && dataSourceListKey &&
                <SingleListOverlay
                    adapter={dataSourceAdapter}
                    clearSelectionOnClose={false}
                    listKey={dataSourceListKey}
                    locale={smartContentStore.locale}
                    onClose={self.handleCloseDataSourceDialog}
                    onConfirm={self.handleConfirmDataSourceDialog}
                    open={self.showDataSourceDialog}
                    overlayType="dialog"
                    preSelectedItem={self.dataSource}
                    resourceKey={dataSourceResourceKey}
                    title={translate('sulu_admin.choose_data_source')}
                />
            }
            {!smartContentStore.loading &&
                <MultiListOverlay
                    adapter="tree_table"
                    clearSelectionOnClose={false}
                    listKey="categories"
                    locale={smartContentStore.locale}
                    onClose={self.handleCloseCategoryDialog}
                    onConfirm={self.handleConfirmCategoryDialog}
                    open={self.showCategoryDialog}
                    options={{rootKey: categoryRootKey}}
                    overlayType="dialog"
                    preSelectedItems={self.categories || []}
                    resourceKey="categories"
                    title={translate('sulu_admin.choose_categories')}
                />
            }
        </Fragment>
    );
}, {
    setup(self) {
        self.updateFilterCriteria = action((smartContentStore: SmartContentStore) => {
            self.dataSource = smartContentStore.dataSource;
            self.includeSubElements = smartContentStore.includeSubElements;
            self.categories = smartContentStore.categories;
            self.categoryOperator = smartContentStore.categoryOperator;
            self.tags = smartContentStore.tags;
            self.types = smartContentStore.types;
            self.tagOperator = smartContentStore.tagOperator;
            self.audienceTargeting = smartContentStore.audienceTargeting;
            self.sortBy = smartContentStore.sortBy;
            self.sortOrder = smartContentStore.sortOrder;
            self.presentation = smartContentStore.presentation;
            self.limit = smartContentStore.limit;
        });

        self.handleConfirm = action(() => {
            const {onClose, smartContentStore} = self.props;

            smartContentStore.audienceTargeting = self.audienceTargeting;
            smartContentStore.categories = self.categories;
            smartContentStore.categoryOperator = self.categoryOperator;
            smartContentStore.dataSource = self.dataSource;
            smartContentStore.includeSubElements = self.includeSubElements;
            smartContentStore.limit = self.limit;
            smartContentStore.sortBy = self.sortBy;
            smartContentStore.sortOrder = self.sortOrder;
            smartContentStore.tagOperator = self.tagOperator;
            smartContentStore.tags = self.tags;
            smartContentStore.types = self.types;
            smartContentStore.presentation = self.presentation;

            onClose();
        });

        self.resetFilterCriteria = action(() => {
            const {defaultValue} = self.props;

            // the default criteria come from "smartContentConfigStore" and contain neither a data source nor categories
            self.dataSource = defaultValue.dataSource as unknown as undefined;
            self.includeSubElements = defaultValue.includeSubFolders;
            self.categories = defaultValue.categories as unknown as undefined;
            self.categoryOperator = defaultValue.categoryOperator;
            self.tags = defaultValue.tags;
            self.types = defaultValue.types;
            self.tagOperator = defaultValue.tagOperator;
            self.audienceTargeting = defaultValue.audienceTargeting;
            self.sortBy = defaultValue.sortBy;
            self.sortOrder = defaultValue.sortMethod;
            self.presentation = defaultValue.presentAs;
            self.limit = defaultValue.limitResult;
        });

        self.handleConfirmDataSourceDialog = action((dataSource: Record<string, any>) => {
            self.dataSource = dataSource;
            self.showDataSourceDialog = false;
        });

        self.handleDataSourceButtonClick = action(() => {
            self.showDataSourceDialog = true;
        });

        self.handleCloseDataSourceDialog = action(() => {
            self.showDataSourceDialog = false;
        });

        self.handleCategoryButtonClick = action(() => {
            self.showCategoryDialog = true;
        });

        self.handleCloseCategoryDialog = action(() => {
            self.showCategoryDialog = false;
        });

        self.handleIncludeSubElementsChange = action((includeSubElementsChange: boolean) => {
            self.includeSubElements = includeSubElementsChange;
        });

        self.handleConfirmCategoryDialog = action((categories: Array<Record<string, any>>) => {
            self.categories = categories;
            self.showCategoryDialog = false;
        });

        self.handleCategoryOperatorChange = action((categoryOperator: string | number) => {
            if (categoryOperator !== 'or' && categoryOperator !== 'and') {
                throw new Error(
                    'The tag operator must either be "or" or "and", but "' + categoryOperator + '" was given.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.categoryOperator = categoryOperator;
        });

        self.handleTagOperatorChange = action((tagOperator: string | number) => {
            if (tagOperator !== 'or' && tagOperator !== 'and') {
                throw new Error(
                    'The tag operator must either be "or" or "and", but "' + tagOperator + '" was given.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.tagOperator = tagOperator;
        });

        self.handleTypesChange = action((type: Array<string>) => {
            self.types = type;
        });

        self.handleAudienceTargetingChange = action((audienceTargeting: boolean) => {
            self.audienceTargeting = audienceTargeting;
        });

        self.handleSortByChange = action((sortBy: string | number) => {
            if (sortBy !== undefined && typeof sortBy !== 'string') {
                throw new Error(
                    'The field for sorting must be a string or undefined, but "' + sortBy + '" was given.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.sortBy = sortBy;
        });

        self.handleSortOrderChange = action((sortOrder: string | number) => {
            if (sortOrder !== 'asc' && sortOrder !== 'desc') {
                throw new Error(
                    'The sort order is only allowed to be "asc" or "desc", but "' + sortOrder + '" was given.'
                    + ' This should not happen and is likely a bug.'
                );
            }
            self.sortOrder = sortOrder;
        });

        self.handlePresentationChange = action((presentation: string | number) => {
            if (typeof presentation !== 'string') {
                throw new Error(
                    'The presentation must be represented as a string, but "' + presentation + '" was given.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.presentation = presentation;
        });

        self.handleLimitChange = action((limit?: number | null | undefined) => {
            self.limit = limit;
        });

        self.updateFilterCriteriaDisposer = autorun(() => self.updateFilterCriteria(self.props.smartContentStore));
        self.tagSelectionStore = new MultiSelectionStore('tags', self.tags || [], undefined, 'ids');
        self.tagSelectionStoreDisposer = autorun(() => {
            self.tags = self.tagSelectionStore.items.map((item) => item.id);
        });
    },
    methods: {
        dataSource: undefined,
        includeSubElements: undefined,
        categories: undefined,
        categoryOperator: undefined,
        tags: undefined,
        tagOperator: undefined,
        types: undefined,
        audienceTargeting: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        limit: undefined,
        presentation: undefined,
        showDataSourceDialog: false,
        showCategoryDialog: false,

        componentWillUnmount() {
            this.updateFilterCriteriaDisposer();
            this.tagSelectionStoreDisposer();
        },
    },
});

decorate(FilterOverlay, {
    dataSource: observable,
    includeSubElements: observable,
    categories: observable,
    categoryOperator: observable,
    tags: observable,
    tagOperator: observable,
    types: observable,
    audienceTargeting: observable,
    sortBy: observable,
    sortOrder: observable,
    limit: observable,
    presentation: observable,
    showDataSourceDialog: observable,
    showCategoryDialog: observable,
});

export default FilterOverlay;
