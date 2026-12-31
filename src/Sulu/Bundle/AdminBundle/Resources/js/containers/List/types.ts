import {RequestPromise} from '../../services/Requester';
import type {ReactNode} from 'react';
import type {IObservableValue} from 'mobx';
import type {Width} from '../../components/Table/types';

export type DataItem = {
    id: string | number,
};

export type ColumnItem = DataItem & {
    hasChildren: boolean,
};

export type SchemaEntry = {
    filterType: string | null | undefined,
    filterTypeParameters: {[key: string]: unknown} | null | undefined,
    label: string,
    name?: string,
    sortable: boolean,
    transformerTypeParameters: {[key: string]: unknown},
    type: string,
    visibility: 'always' | 'yes' | 'no' | 'never',
    width?: Width,
};

export type Schema = {
    [key: string]: SchemaEntry,
};

export type SortOrder = 'asc' | 'desc';

export type ActionConfig = {
    disabled?: boolean,
    icon: string,
    label?: string,
    onClick: (() => void) | null | undefined,
};

export type ItemActionConfig = {
    disabled?: boolean,
    icon: string,
    onClick: ((rowId: string | number, index: number) => void) | null | undefined,
};

export type ItemActionsProvider = (item?: Record<string, any> | null | undefined) => Array<ItemActionConfig>;

export type AdapterOptions = {[key: string]: unknown};

export type ListAdapterProps = {
    active: string | null | undefined | number,
    activeItems: Array<string | null | undefined | number> | null | undefined,
    adapterOptions?: AdapterOptions,
    data: Array<any>,
    disabledIds: Array<string | number>,
    itemActionsProvider?: ItemActionsProvider,
    limit: number,
    loading: boolean,
    onAllSelectionChange: ((selected?: boolean) => void) | null | undefined,
    onItemActivate: (itemId?: string | null | undefined | number) => void,
    onItemAdd: ((id?: string | null | undefined | number) => void) | null | undefined,
    onItemClick: ((itemId: string | number) => void) | null | undefined,
    onItemDeactivate: (itemId: string | number) => void,
    onItemSelectionChange: ((rowId: string | number, selected?: boolean) => void) | null | undefined,
    onLimitChange: (limit: number) => void,
    onPageChange: (page: number) => void,
    onRequestItemCopy: ((id: string | number) => Promise<ResolveCopyArgument>) | null | undefined,
    onRequestItemDelete: ((id: string | number) => Promise<ResolveDeleteArgument>) | null | undefined,
    onRequestItemMove: ((id: string | number) => Promise<ResolveMoveArgument>) | null | undefined,
    onRequestItemOrder: ((id: string | number, position: number) => Promise<ResolveOrderArgument>) | null | undefined,
    onSort: (column: string, order: SortOrder) => void,
    options: Record<string, any>,
    page: number | null | undefined,
    pageCount: number | null | undefined,
    paginated: boolean,
    schema: Schema,
    selections: Array<number | string>,
    sortColumn: string | null | undefined,
    sortOrder: SortOrder | null | undefined,
};

export type ObservableOptions = {
    // every other observable or computed value is sent as request parameter as well
    [key: string]: {get(): unknown} | null | undefined,
    excludedIds?: {get(): Array<string | number> | undefined},
    locale?: IObservableValue<string | undefined> | null | undefined,
    page: IObservableValue<number | undefined>,
};

export type LoadOptions = {
    limit?: number,
    locale?: string | null | undefined,
    page?: number,
    sortBy?: string,
    sortOrder?: SortOrder,
};

export interface LoadingStrategyInterface {
    load(
        resourceKey: string,
        options: LoadOptions,
        parentId?: string | null | undefined | number
    ): RequestPromise<Record<string, any>>,
    setStructureStrategy(structureStrategy: StructureStrategyInterface): void,
}

export type LoadingStrategyOptions = {
    paginated?: boolean,
};

export interface StructureStrategyInterface {
    readonly activate?: (id?: string | null | undefined | number) => void,
    readonly activeItems?: Array<any>,
    readonly addItem: (item: Record<string, any>, parentId?: string | null | undefined | number) => void,
    readonly clear: (parentId?: string | null | undefined | number) => void,
    readonly data: Array<any>,
    readonly deactivate?: (id?: string | null | undefined | number) => void,
    readonly findById: (identifier: string | number) => Record<string, any> | null | undefined,
    readonly order: (id: string | number, position: number) => void,
    readonly remove: (id: string | number) => void,
    readonly visibleItems: Array<Record<string, any>>,
}

export type TreeItem = {
    children: Array<TreeItem>,
    data: DataItem,
    hasChildren: boolean,
};

export interface FieldTransformer {
    transform(value: any, parameters: {[key: string]: unknown}, item: Record<string, any>): ReactNode,
}

export type ResolveCopyArgument = {copied: boolean, parent?: Record<string, any> | null | undefined};
export type ResolveDeleteArgument = {deleted: boolean};
export type ResolveMoveArgument = {moved: boolean, parent?: Record<string, any> | null | undefined};
export type ResolveOrderArgument = {ordered: boolean};
