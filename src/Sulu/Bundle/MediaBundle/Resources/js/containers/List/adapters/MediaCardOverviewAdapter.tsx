import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {inherit} from 'sulu-admin-bundle/containers/List/adapters/AbstractAdapter';
import {AbstractAdapter, FlatStructureStrategy, InfiniteLoadingStrategy} from 'sulu-admin-bundle/containers';
import MediaCardAdapter from './MediaCardAdapter';
import type {ListAdapterProps} from 'sulu-admin-bundle/containers';

const EDIT_ICON = 'su-pen';

const MediaCardOverviewAdapter = inherit(extendable(function MediaCardOverviewAdapter(props: ListAdapterProps) {
    return (
        <MediaCardAdapter
            {...props}
            icon={EDIT_ICON}
        />
    );
}, {
    statics: {
        LoadingStrategy: InfiniteLoadingStrategy,
        StructureStrategy: FlatStructureStrategy,
        icon: 'su-th-large',
    },
}), AbstractAdapter);

export default MediaCardOverviewAdapter;
