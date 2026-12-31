export type EndpointConfiguration = {
    [key: string]: {
        routes: {
            detail?: string,
            list?: string,
            prefill?: string,
        },
    },
};

export type ListOptions = {
    limit?: number | null | undefined,
    locale?: string | null | undefined,
    page?: number | null | undefined,
    /** additional query parameters */
    [key: string]: unknown,
};
