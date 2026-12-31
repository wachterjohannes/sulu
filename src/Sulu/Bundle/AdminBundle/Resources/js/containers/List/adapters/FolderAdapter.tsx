import React from 'react';
import {extendable} from '../../../compat/extendable';
import FolderList from '../../../components/FolderList';
import Pagination from '../../../components/Pagination';
import {translate} from '../../../utils/Translator';
import FlatStructureStrategy from '../structureStrategies/FlatStructureStrategy';
import DefaultLoadingStrategy from '../loadingStrategies/DefaultLoadingStrategy';
import AbstractAdapter, {inherit} from './AbstractAdapter';
import type {ListAdapterProps} from '../types';

const getInfoText = (item: Record<string, any>) => {
    const label = (item.objectCount === 1)
        ? translate('sulu_admin.object')
        : translate('sulu_admin.objects');

    return `${item.objectCount} ${label}`;
};

export default inherit(extendable(function FolderAdapter(props: ListAdapterProps) {
    const {
        data,
        limit,
        loading,
        onItemClick,
        onLimitChange,
        onPageChange,
        page,
        paginated,
        pageCount,
    } = props;

    const folderList = (
        <FolderList onFolderClick={onItemClick}>
            {data.map((item: Record<string, any>) => (
                // TODO: Don't access properties like "title" directly.
                <FolderList.Folder
                    hasPermissions={item._hasPermissions}
                    id={item.id}
                    info={getInfoText(item)}
                    key={item.id}
                    title={item.title}
                />
            ))}
        </FolderList>
    );

    if (!paginated || (page === 1 && data.length === 0)) {
        return folderList;
    }

    if (pageCount === undefined) {
        return folderList;
    }

    return (
        <Pagination
            currentLimit={limit}
            currentPage={page}
            loading={loading}
            onLimitChange={onLimitChange}
            onPageChange={onPageChange}
            totalPages={pageCount}
        >
            {folderList}
        </Pagination>
    );
}, {
    defaultProps: {
        data: [],
    },
    statics: {
        LoadingStrategy: DefaultLoadingStrategy,
        StructureStrategy: FlatStructureStrategy,
        icon: 'su-folder',
        getInfoText,
    },
}), AbstractAdapter);
