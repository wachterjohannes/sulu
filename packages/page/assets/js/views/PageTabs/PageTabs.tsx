import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ResourceTabs} from 'sulu-admin-bundle/views';
import webspaceStore from '../../stores/webspaceStore';
import type {ViewProps} from 'sulu-admin-bundle/containers';

export default extendable(function PageTabs(props: ViewProps) {
    const {
        route: {
            options: {
                titleProperty = 'title',
            },
        },
        router: {
            attributes: {
                webspace,
            },
        },
    } = props;

    if (typeof webspace !== 'string') {
        throw new Error('The "webspace" router attribute must be a string!');
    }

    return (
        <ResourceTabs
            {...props}
            locales={webspaceStore.getWebspace(webspace).allLocalizations.map((localization) => localization.name)}
            titleProperty={titleProperty}
        />
    );
});
