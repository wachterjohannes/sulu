import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import MultiItemSelection from '../../components/MultiItemSelection';
import {translate} from '../../utils/Translator';
import smartContentConfigStore from './stores/smartContentConfigStore';
import SmartContentStore from './stores/SmartContentStore';
import FilterOverlay from './FilterOverlay';
import SmartContentItem from './SmartContentItem';
import type {FilterCriteria, Presentation, SmartContentConfig} from './types';

type Props = {
    categoryRootKey?: string,
    defaultValue: FilterCriteria,
    disabled: boolean,
    fieldLabel: string | null | undefined,
    onItemClick?: (id: number | string, item?: Record<string, any> | null | undefined) => void,
    presentations: Array<Presentation>,
    store: SmartContentStore,
};

interface SmartContentSelf {
    config: SmartContentConfig,
    sections: Array<string>,
    showFilterOverlay: boolean,
    initialize(): void,
    handleFilterClick: () => void,
    handleFilterOverlayClose: () => void,
}

const SmartContent = extendable(function SmartContent(props: Props, self: SmartContentSelf) {
    const {categoryRootKey, defaultValue, disabled, fieldLabel, onItemClick, store} = props;

    const presentations = props.presentations.reduce((presentations, presentation) => {
        presentations[presentation.name] = presentation.value;
        return presentations;
    }, {});

    return (
        <Fragment>
            <MultiItemSelection
                disabled={disabled}
                label={translate('sulu_admin.smart_content_label', {count: store.items.length})}
                leftButton={{
                    icon: 'su-filter',
                    onClick: self.handleFilterClick,
                }}
                loading={store.itemsLoading || store.loading}
                onItemClick={onItemClick}
                sortable={false}
            >
                {store.items.map((item, index) => (
                    <MultiItemSelection.Item id={item.id} index={index + 1} key={index} value={item}>
                        <SmartContentItem item={item} />
                    </MultiItemSelection.Item>
                ))}
            </MultiItemSelection>
            <FilterOverlay
                categoryRootKey={categoryRootKey}
                dataSourceAdapter={self.config.datasourceAdapter}
                dataSourceListKey={self.config.datasourceListKey}
                dataSourceResourceKey={self.config.datasourceResourceKey}
                defaultValue={defaultValue}
                onClose={self.handleFilterOverlayClose}
                open={self.showFilterOverlay}
                presentations={presentations}
                sections={self.sections}
                smartContentStore={store}
                sortings={self.config.sorting}
                title={translate('sulu_admin.filter_overlay_title', {fieldLabel: fieldLabel || ''})}
                types={self.config.types}
            />
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        presentations: [],
    },
    setup(self) {
        self.sections = [];

        self.handleFilterClick = action(() => {
            self.showFilterOverlay = true;
        });

        self.handleFilterOverlayClose = action(() => {
            self.showFilterOverlay = false;
        });

        self.initialize();
    },
    methods: {
        showFilterOverlay: false,

        initialize() {
            const {store} = this.props;

            this.config = smartContentConfigStore.getConfig(store.provider);

            if (this.config.datasourceResourceKey && this.config.datasourceAdapter) {
                this.sections.push('datasource');
            }

            if (this.config.categories) {
                this.sections.push('categories');
            }

            if (this.config.tags) {
                this.sections.push('tags');
            }

            if (this.config.audienceTargeting) {
                this.sections.push('audienceTargeting');
            }

            if (this.config.sorting.length > 0) {
                this.sections.push('sorting');
            }

            if (this.config.types && this.config.types.length > 0){
                this.sections.push('types');
            }

            if (this.config.presentAs && this.props.presentations.length > 0) {
                this.sections.push('presentation');
            }

            if (this.config.limit) {
                this.sections.push('limit');
            }
        },
    },
});

decorate(SmartContent, {
    showFilterOverlay: observable,
    initialize: action,
});

export default SmartContent;
