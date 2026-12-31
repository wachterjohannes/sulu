import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import searchResultStyles from './searchResult.scss';

type Props = {
    description: string | null | undefined,
    title: string | null | undefined,
    url: string | null | undefined,
};

export default extendable(function SearchResult({description, title, url}: Props) {
    return (
        <div className={searchResultStyles.searchResult}>
            <div className={searchResultStyles.title}>{title}</div>
            <div className={searchResultStyles.url}>{url}</div>
            <div className={searchResultStyles.description}>{description}</div>
        </div>
    );
}, {
    alwaysRenders: true,
});
