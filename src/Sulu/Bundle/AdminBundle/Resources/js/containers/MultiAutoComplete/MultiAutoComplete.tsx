import React from 'react';
import {action} from 'mobx';
import {extendable} from '../../compat/extendable';
import MultiAutoCompleteComponent from '../../components/MultiAutoComplete';
import SearchStore from '../../stores/SearchStore';
import MultiSelectionStore from '../../stores/MultiSelectionStore';
import ResourceRequester from '../../services/ResourceRequester';
import snackbarStore from '../../stores/snackbarStore';
import {translate} from '../../utils/Translator';

type Props = {
    allowAdd: boolean,
    disabled: boolean,
    displayProperty: string,
    id?: string,
    idProperty: string,
    inputRef?: (ref?: HTMLInputElement | null | undefined) => void,
    options: Record<string, any>,
    searchProperties: Array<string>,
    selectionStore: MultiSelectionStore<string | number>,
};

interface MultiAutoCompleteSelf {
    searchStore: SearchStore,
    handleChange: (value: Array<Record<string, any>>) => void,
    handleSearch: (query: string) => void,
}

export default extendable(function MultiAutoComplete(props: Props, self: MultiAutoCompleteSelf) {
    const {
        allowAdd,
        disabled,
        displayProperty,
        id,
        idProperty,
        inputRef,
        searchProperties,
        selectionStore,
    } = props;

    return (
        <MultiAutoCompleteComponent
            allowAdd={allowAdd}
            disabled={disabled}
            displayProperty={displayProperty}
            id={id}
            idProperty={idProperty}
            inputRef={inputRef}
            loading={self.searchStore.loading || selectionStore.loading}
            onChange={self.handleChange}
            onSearch={self.handleSearch}
            searchProperties={searchProperties}
            suggestions={self.searchStore.searchResults}
            value={selectionStore.items || []}
        />
    );
}, {
    defaultProps: {
        allowAdd: false,
        disabled: false,
        idProperty: 'id',
        options: {},
    },
    setup(self) {
        self.handleChange = (value: Array<Record<string, any>>) => {
            const {allowAdd, displayProperty, idProperty, selectionStore} = self.props;

            if (allowAdd) {
                const newlyTypedItem = value.find((item) => item[displayProperty] === undefined);

                if (newlyTypedItem) {
                    const typedValue = newlyTypedItem[idProperty];
                    const itemsWithoutNew = value.filter((item) => item !== newlyTypedItem);

                    const tempItem = {[idProperty]: typedValue, [displayProperty]: typedValue};
                    selectionStore.set([...itemsWithoutNew, tempItem]);
                    self.searchStore.clearSearchResults();

                    ResourceRequester.post(selectionStore.resourceKey, {[displayProperty]: typedValue})
                        .then(action((createdItem) => {
                            selectionStore.set([...itemsWithoutNew, createdItem]);
                        }))
                        .catch(action(() => {
                            selectionStore.set(itemsWithoutNew);
                            snackbarStore.add(
                                {text: translate('sulu_admin.multi_auto_complete_create_error'), type: 'error'},
                                4000
                            );
                        }));

                    return;
                }
            }

            selectionStore.set(value);
            self.searchStore.clearSearchResults();
        };

        self.handleSearch = (query: string) => {
            const {selectionStore} = self.props;
            self.searchStore.search(query, selectionStore.ids);
        };

        const {
            options,
            searchProperties,
            selectionStore,
        } = self.props;

        self.searchStore = new SearchStore(
            selectionStore.resourceKey,
            searchProperties,
            {...options, ...selectionStore.requestParameters},
            selectionStore.locale
        );
    },
});
