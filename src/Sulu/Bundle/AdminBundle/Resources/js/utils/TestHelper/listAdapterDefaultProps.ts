const listAdapterDefaultProps = {
    active: undefined,
    activeItems: undefined,
    data: [],
    disabledIds: [],
    limit: 10,
    loading: false,
    onAllSelectionChange: undefined,
    // @ts-ignore
    onItemActivate: jest.fn(),
    onItemAdd: undefined,
    onItemClick: undefined,
    // @ts-ignore
    onItemDeactivate: jest.fn(),
    onItemSelectionChange: undefined,
    // @ts-ignore
    onLimitChange: jest.fn(),
    // @ts-ignore
    onPageChange: jest.fn(),
    onRequestItemCopy: undefined,
    onRequestItemDelete: undefined,
    onRequestItemMove: undefined,
    onRequestItemOrder: undefined,
    // @ts-ignore
    onSort: jest.fn(),
    options: {},
    page: undefined,
    pageCount: undefined,
    schema: {},
    selections: [],
    paginated: true,
    sortColumn: undefined,
    sortOrder: undefined,
};

export default listAdapterDefaultProps;
