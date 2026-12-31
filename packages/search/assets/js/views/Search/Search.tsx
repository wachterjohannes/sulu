import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {withToolbar} from 'sulu-admin-bundle/containers';
import SearchContainer from '../../containers/Search';
import type {ViewProps} from 'sulu-admin-bundle/containers';

const Search = extendable(function Search({router}: ViewProps) {
    return (
        <SearchContainer router={router} />
    );
}, {
    alwaysRenders: true,
});

export default withToolbar(Search, function() {
    return {};
});
