import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Icon, Loader} from 'sulu-admin-bundle/components';
import Pagination from 'sulu-admin-bundle/components/Pagination';
import {Router} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import jexl from 'jexl';
import searchStore from './stores/searchStore';
import searchResourceStore from './stores/searchResourceStore';
import SearchField from './SearchField';
import SearchResult from './SearchResult';
import searchStyles from './search.scss';
import searchResultStyles from './searchResult.scss';
import type {SearchResource} from './types';

type Props = {
    router: Router,
};

type Self = {
    query: string | null | undefined,
    searchResources: {[resourceKey: string]: SearchResource} | null | undefined,
    resourceKey: string | null | undefined,
    handleSearchResourceChange: (resourceKey?: string | null | undefined) => void,
    handleQueryChange: (query?: string | null | undefined) => void,
    handleLimitChange: (limit: number) => void,
    handlePageChange: (page: number) => void,
    handleSearch: () => void,
    handleResultClick: (index: number) => void,
};

const Search = extendable(function Search(props: Props, self: Self) {
    const {searchResources} = self;

    if (!searchResources) {
        return <Loader />;
    }

    const results = searchStore.result.map((result, index) => (
        <SearchResult
            description={result.description || ''}
            icon={searchResources[result.resourceKey] ? searchResources[result.resourceKey].icon : null}
            image={result.imageUrl || null}
            index={index}
            key={result.id}
            locale={result.locale || null}
            onClick={self.handleResultClick}
            resource={
                searchResources[result.resourceKey]
                    ? translate(searchResources[result.resourceKey].name)
                    : ''
            }
            title={result.title}
        />
    ));

    return (
        <div className={searchStyles.search}>
            <SearchField
                onQueryChange={self.handleQueryChange}
                onSearch={self.handleSearch}
                onSearchResourceChange={self.handleSearchResourceChange}
                query={self.query || undefined}
                resourceKey={self.resourceKey}
                searchResources={searchResources}
            />
            {searchStore.loading &&
                <Loader />
            }
            {!searchStore.loading && searchStore.query && searchStore.result.length === 0 &&
                <div className={searchStyles.nothingHint}>
                    <div className={searchStyles.nothingIcon}>
                        <Icon name="su-battery-low" />
                    </div>
                    {translate('sulu_search.nothing_found')}
                </div>
            }
            {!searchStore.loading && searchStore.result.length > 0 &&
                <div className={searchResultStyles.searchResultsOuterContainer}>
                    <Pagination
                        currentLimit={searchStore.limit}
                        currentPage={searchStore.page}
                        loading={searchStore.loading}
                        onLimitChange={self.handleLimitChange}
                        onPageChange={self.handlePageChange}
                        totalPages={searchStore.pages}
                    >
                        {results}
                    </Pagination>
                </div>
            }
        </div>
    );
}, {
    setup(self) {
        self.handleSearchResourceChange = action((resourceKey) => {
            self.resourceKey = resourceKey;
        });

        self.handleQueryChange = action((query) => {
            self.query = query;
        });

        self.handleLimitChange = (limit) => {
            searchStore.setLimit(limit);
        };

        self.handlePageChange = (page) => {
            searchStore.setPage(page);
        };

        self.handleSearch = () => {
            searchStore.search(self.query, self.resourceKey);
        };

        self.handleResultClick = (index) => {
            if (!self.searchResources) {
                throw new Error(
                    'The indexes must be available to route to a search result! '
                    + 'This should not happen and is likely a bug.'
                );
            }

            const result = searchStore.result[index];
            const {
                route: {
                    name: routeName,
                    resultToRoute,
                    resultToRouteName,
                },
            } = self.searchResources[result.resourceKey];

            let route = routeName;

            if (resultToRouteName) {
                Object.keys(resultToRouteName).forEach((resultPath) => {
                    route = route.replace(`{${resultToRouteName[resultPath]}}`, `${jexl.evalSync(resultPath, result)}`);
                });
            }

            const {router} = self.props;
            router.navigate(
                route,
                Object.keys(resultToRoute).reduce((parameters, resultPath) => {
                    parameters[resultToRoute[resultPath]] = jexl.evalSync(resultPath, result);
                    return parameters;
                }, {})
            );
        };
    },
    methods: {
        query: undefined,
        searchResources: undefined,
        resourceKey: undefined,

        componentDidMount: action(function(this: Self & {props: Props}) {
            this.query = searchStore.query;
            this.resourceKey = searchStore.resourceKey;
            searchResourceStore.loadSearchResources()
                .then(action((searchResources: {[resourceKey: string]: SearchResource}) => {
                    this.searchResources = {...searchResources};
                }));
        }),
    },
});

decorate(Search, {
    query: observable,
    searchResources: observable,
    resourceKey: observable,
});

export default Search;
