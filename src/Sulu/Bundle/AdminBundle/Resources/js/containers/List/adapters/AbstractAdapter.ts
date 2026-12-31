import {extendable} from '../../../compat/extendable';
import type {
    ListAdapterProps,
    LoadingStrategyInterface,
    LoadingStrategyOptions,
    StructureStrategyInterface,
} from '../types';
import type {Component} from 'react';

export interface ListAdapterStatics {
    LoadingStrategy: new (options: LoadingStrategyOptions) => LoadingStrategyInterface,
    StructureStrategy: new () => StructureStrategyInterface,
    hasColumnOptions: boolean,
    icon: string,
    paginatable: boolean,
    searchable: boolean,
}

/** Everything that can be registered as list adapter: our components and the classes which extend them. */
export type ListAdapter = ListAdapterStatics
    & (new (props: ListAdapterProps, context?: any) => Component<ListAdapterProps>);

/** Lets an adapter inherit members and statics from another one, like "class TableAdapter extends AbstractAdapter". */
export const inherit = <C extends {prototype: any}, P extends {prototype: any}>(
    Adapter: C,
    Parent: P
): C & Omit<P, keyof C> => {
    Object.setPrototypeOf(Adapter, Parent);
    Object.setPrototypeOf(Adapter.prototype, Parent.prototype);

    return Adapter as C & Omit<P, keyof C>;
};

// the strategies and the icon have to be defined by the adapters which extend this one
export default extendable<ListAdapterProps, object, ListAdapterStatics>(function AbstractAdapter() {
    return null;
}, {
    alwaysRenders: true,
    statics: {
        hasColumnOptions: false,
        paginatable: true,
        searchable: true,
    } as ListAdapterStatics,
});
