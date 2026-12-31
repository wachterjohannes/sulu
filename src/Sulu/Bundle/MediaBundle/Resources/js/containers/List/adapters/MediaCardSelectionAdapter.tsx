import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {inherit} from 'sulu-admin-bundle/containers/List/adapters/AbstractAdapter';
import {AbstractAdapter, FlatStructureStrategy, InfiniteLoadingStrategy} from 'sulu-admin-bundle/containers';
import MediaCardAdapter from './MediaCardAdapter';
import type {ListAdapterProps} from 'sulu-admin-bundle/containers';

const SELECT_ICON = 'su-check';

interface MediaCardSelectionAdapterSelf {
    handleItemClick: (itemId: string | number, selected: boolean) => void,
}

const MediaCardSelectionAdapter = inherit(extendable(function MediaCardSelectionAdapter(
    props: ListAdapterProps,
    // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
    self: MediaCardSelectionAdapterSelf
) {
    const {onItemSelectionChange} = props;

    return (
        <MediaCardAdapter
            {...props}
            icon={SELECT_ICON}
            onItemClick={onItemSelectionChange}
            showCoverWhenSelected={true}
        />
    );
}, {
    setup(self) {
        self.handleItemClick = (itemId: string | number, selected: boolean) => {
            const {onItemSelectionChange} = self.props;

            if (onItemSelectionChange) {
                onItemSelectionChange(itemId, selected);
            }
        };
    },
    statics: {
        LoadingStrategy: InfiniteLoadingStrategy,
        StructureStrategy: FlatStructureStrategy,
        icon: 'su-th-large',
    },
}), AbstractAdapter);

export default MediaCardSelectionAdapter;
