import React from 'react';
import {extendable} from '../../compat/extendable';
import SingleAutoCompleteComponent from '../../components/SingleAutoComplete';
import SearchStore from '../../stores/SearchStore';
import SingleSelectionStore from '../../stores/SingleSelectionStore';

type Props = {
    disabled: boolean,
    displayProperty: string,
    id?: string,
    options: Record<string, any>,
    searchProperties: Array<string>,
    selectionStore: SingleSelectionStore<string | number>,
};

interface SingleAutoCompleteSelf {
    searchStore: SearchStore,
    handleChange: (value?: Record<string, any> | null | undefined) => void,
    handleSearch: (query: string) => void,
}

export default extendable(function SingleAutoComplete(props: Props, self: SingleAutoCompleteSelf) {
    const {
        disabled,
        displayProperty,
        id,
        searchProperties,
        selectionStore,
    } = props;

    return (
        <SingleAutoCompleteComponent
            disabled={disabled}
            displayProperty={displayProperty}
            id={id}
            loading={self.searchStore.loading || selectionStore.loading}
            onChange={self.handleChange}
            onSearch={self.handleSearch}
            searchProperties={searchProperties}
            suggestions={self.searchStore.searchResults}
            value={selectionStore.item}
        />
    );
}, {
    defaultProps: {
        disabled: false,
        options: {},
    },
    setup(self) {
        self.handleChange = (value?: Record<string, any> | null | undefined) => {
            const {selectionStore} = self.props;
            selectionStore.set(value as Record<string, any>);
            self.searchStore.clearSearchResults();
        };

        self.handleSearch = (query: string) => {
            self.searchStore.search(query);
        };

        const {options, selectionStore, searchProperties} = self.props;

        self.searchStore = new SearchStore(
            selectionStore.resourceKey,
            searchProperties,
            options,
            selectionStore.locale
        );
    },
});
