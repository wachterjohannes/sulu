import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Breadcrumb} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import type {BreadcrumbItem, BreadcrumbItems} from './types';

type Props = {
    onNavigate: (collectionId?: string | number) => void,
    resourceStore: ResourceStore,
};

interface CollectionBreadcrumbSelf {
    readonly breadcrumb: BreadcrumbItems | null | undefined,
    handleNavigate: (collectionId?: string | number) => void,
}

const CollectionBreadcrumb = extendable(function CollectionBreadcrumb(props: Props, self: CollectionBreadcrumbSelf) {
    const Item = Breadcrumb.Item;
    const breadcrumb = self.breadcrumb;
    const rootItemTitle = translate('sulu_media.all_media');

    if (!breadcrumb || !breadcrumb.length) {
        return (
            <Breadcrumb>
                <Item>{rootItemTitle}</Item>
            </Breadcrumb>
        );
    } else if (breadcrumb.length === 1) {
        const firstItem = breadcrumb[0];

        return (
            <Breadcrumb onItemClick={self.handleNavigate}>
                <Item>{rootItemTitle}</Item>
                <Item>{firstItem.title}</Item>
            </Breadcrumb>
        );
    }

    const lastItem = breadcrumb[breadcrumb.length - 1];
    const penultimateItem = breadcrumb[breadcrumb.length - 2];

    return (
        <Breadcrumb onItemClick={self.handleNavigate}>
            <Item>{rootItemTitle}</Item>
            <Item value={penultimateItem.id}>...</Item>
            <Item>{lastItem.title}</Item>
        </Breadcrumb>
    );
}, {
    setup(self) {
        self.handleNavigate = (collectionId?: string | number) => {
            self.props.onNavigate(collectionId);
        };
    },
    methods: {
        get breadcrumb(): BreadcrumbItems | null | undefined {
            const {resourceStore} = this.props;
            const {data} = resourceStore;

            if (!data._embedded) {
                return null;
            }

            const {
                _embedded: {
                    breadcrumb,
                },
            } = data;
            const currentCollection = CollectionBreadcrumb.getCurrentCollectionItem(data);

            return breadcrumb ? [...breadcrumb, currentCollection] : [currentCollection];
        },
    },
    statics: {
        getCurrentCollectionItem(data: Record<string, any>): BreadcrumbItem {
            return {
                id: data.id,
                title: data.title,
            };
        },
    },
});

decorate(CollectionBreadcrumb, {
    breadcrumb: computed,
});

export default CollectionBreadcrumb;
