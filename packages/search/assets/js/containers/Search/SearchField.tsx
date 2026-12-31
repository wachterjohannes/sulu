import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ArrowMenu, Icon} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import searchFieldStyles from './searchField.scss';
import type {SearchResource} from './types';

type Props = {
    onQueryChange: (query?: string | null | undefined) => void,
    onSearch: () => void,
    onSearchResourceChange: (resourceKey?: string | null | undefined) => void,
    query: string,
    resourceKey: string | null | undefined,
    searchResources: {[searchResource: string]: SearchResource} | null | undefined,
};

interface SearchFieldSelf {
    showSearchResources: boolean,
    get allSearchResources(): Array<SearchResource> | null | undefined,
    get searchResource(): SearchResource | null | undefined,
    handleSearchResourceClick: () => void,
    handleSearchResourceClose: () => void,
    handleSearchResourceChange: (value?: string | null | undefined) => void,
    handleQueryChange: (event: React.SyntheticEvent<HTMLInputElement>) => void,
    handleQueryKeyPress: (event: React.KeyboardEvent<HTMLInputElement>) => void,
    handleClearClick: () => void,
}

const SearchField = extendable(function SearchField(props: Props, self: SearchFieldSelf) {
    const {onSearch, query} = props;
    const everythingTranslation = translate('sulu_search.everything');

    return (
        <Fragment>
            <div className={searchFieldStyles.searchField}>
                <ArrowMenu
                    anchorElement={
                        <button
                            className={searchFieldStyles.searchResourceButton}
                            onClick={self.handleSearchResourceClick}
                            type="button"
                        >
                            <span className={searchFieldStyles.searchResource}>
                                {self.searchResource ? translate(self.searchResource.name) : everythingTranslation}
                            </span>
                            <Icon name="su-angle-down" />
                        </button>
                    }
                    onClose={self.handleSearchResourceClose}
                    open={self.showSearchResources}
                >
                    <ArrowMenu.SingleItemSection
                        onChange={self.handleSearchResourceChange}
                        value={self.searchResource ? self.searchResource.resourceKey : undefined}
                    >
                        <ArrowMenu.Item value={undefined}>{everythingTranslation}</ArrowMenu.Item>
                        {self.allSearchResources
                            ? self.allSearchResources.map((searchResource: SearchResource) => (
                                <ArrowMenu.Item key={searchResource.resourceKey} value={searchResource.resourceKey}>
                                    {translate(searchResource.name)}
                                </ArrowMenu.Item>
                            ))
                            : []
                        }
                    </ArrowMenu.SingleItemSection>
                </ArrowMenu>
                <div className={searchFieldStyles.inputContainer}>
                    <input
                        autoFocus={true}
                        className={searchFieldStyles.input}
                        onChange={self.handleQueryChange}
                        onKeyPress={self.handleQueryKeyPress}
                        value={query}
                    />
                    {query &&
                        <Icon
                            className={searchFieldStyles.clearIcon}
                            name="su-times"
                            onClick={self.handleClearClick}
                        />
                    }
                    <Icon className={searchFieldStyles.searchIcon} name="su-search" onClick={onSearch} />
                </div>
            </div>
            <p className={searchFieldStyles.hint}>
                {translate('sulu_search.search_hint')}
            </p>
        </Fragment>
    );
}, {
    defaultProps: {
        query: '',
    },
    setup(self) {
        self.handleSearchResourceClick = action(() => {
            self.showSearchResources = true;
        });

        self.handleSearchResourceClose = action(() => {
            self.showSearchResources = false;
        });

        self.handleSearchResourceChange = action((value?: string | null | undefined) => {
            const {onSearchResourceChange, onSearch} = self.props;
            self.showSearchResources = false;
            onSearchResourceChange(value);
            onSearch();
        });

        self.handleQueryChange = (event: React.SyntheticEvent<HTMLInputElement>) => {
            const {onQueryChange} = self.props;
            onQueryChange(event.currentTarget.value);
        };

        self.handleQueryKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
                const {onSearch} = self.props;
                onSearch();
            }
        };

        self.handleClearClick = () => {
            const {onQueryChange, onSearch} = self.props;
            onQueryChange(undefined);
            onSearch();
        };
    },
    methods: {
        showSearchResources: false,

        get allSearchResources(): Array<SearchResource> | null | undefined {
            const {searchResources} = this.props;

            if (!searchResources) {
                return undefined;
            }

            return (Object.values(searchResources) as any);
        },

        get searchResource(): SearchResource | null | undefined {
            const {resourceKey, searchResources} = this.props;

            if (!resourceKey || !searchResources) {
                return undefined;
            }

            return searchResources[resourceKey];
        },
    },
});

decorate(SearchField, {
    showSearchResources: observable,
    allSearchResources: computed,
    searchResource: computed,
});

export default SearchField;
