import {isArrayLike} from 'mobx';
import {transformDateForUrl} from '../../utils/Date';
import RequestPromise from './RequestPromise';
import type {HandleResponseHook} from './types';

const defaultOptions = {
    credentials: 'same-origin' as const,
    headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
};

function transformResponseObject(data: Record<string, any>) {
    return Object.keys(data).reduce((transformedData: Record<string, any>, key) => {
        const value = data[key];

        if (value === null) {
            transformedData[key] = undefined;

            return transformedData;
        }

        if (isArrayLike(value)) {
            transformedData[key] = transformResponseArray(value);

            return transformedData;
        }

        if (value instanceof Object) {
            transformedData[key] = transformResponseObject(value);

            return transformedData;
        }

        transformedData[key] = value;

        return transformedData;
    }, {});
}

function transformResponseArray(data: Array<Record<string, any>>) {
    return data.map((value) => {
        if (value instanceof Object) {
            return transformResponseObject(value);
        }

        return value;
    });
}

function transformRequestObject(data: Record<string, any>): Record<string, any> {
    return Object.keys(data).reduce((transformedData: Record<string, any>, key) => {
        const value = data[key];

        if (value === undefined || value === null) {
            transformedData[key] = null;

            return transformedData;
        }

        if (value instanceof Date) {
            transformedData[key] = transformDateForUrl(value);

            return transformedData;
        }

        if (isArrayLike(value)) {
            transformedData[key] = transformRequestArray(value);

            return transformedData;
        }

        if (value instanceof Object) {
            transformedData[key] = transformRequestObject(value);

            return transformedData;
        }

        transformedData[key] = value;

        return transformedData;
    }, {});
}

function transformRequestArray(data) {
    return data.map((value) => {
        if (value instanceof Date) {
            return transformDateForUrl(value);
        }

        if (isArrayLike(value)) {
            return transformRequestArray(value);
        }

        if (value instanceof Object) {
            return transformRequestObject(value);
        }

        return value;
    });
}

function transformRequestData(data: Record<string, any> | Array<Record<string, any>>) {
    if (isArrayLike(data)) {
        return transformRequestArray(data);
    }

    return transformRequestObject(data);
}

function handleResponse(response: Response, options?: Record<string, any> | null | undefined): Response {
    for (const handleResponseHook of Requester.handleResponseHooks) {
        handleResponseHook(response, options);
    }

    return response;
}

function handleJsonResponse(
    response: Response,
    options?: Record<string, any> | null | undefined
): Promise<Record<string, any> | Array<Record<string, any>>> {
    response = handleResponse(response, options);

    if (!response.ok) {
        return Promise.reject(response);
    }

    if (response.status === 204) {
        // Return empty object if status code says that there is no content
        return Promise.resolve({});
    }

    return response.json().then((data) => {
        if (isArrayLike(data)) {
            return transformResponseArray(data);
        }

        return transformResponseObject(data);
    });
}

function handleObjectResponse(
    response: Response,
    options?: Record<string, any> | null | undefined
): Promise<Record<string, any>> {
    return handleJsonResponse(response, options).then((response) => {
        if (isArrayLike(response)) {
            throw Error('Response was expected to be an object, but an array was given');
        }

        return response;
    });
}

function createAbortableFetchCall(input: RequestInfo, init?: RequestInit): RequestPromise<any> {
    let promiseResolve, promiseReject;
    const requestPromise = new RequestPromise(function(resolve, reject) {
        promiseResolve = resolve;
        promiseReject = reject;
    });

    const abortController = new AbortController();
    requestPromise.setAbortController(abortController);

    fetch(input, {...defaultOptions, ...init, signal: abortController.signal})
        .then(promiseResolve)
        .catch(promiseReject);

    return requestPromise;
}

export default class Requester {
    static handleResponseHooks: Array<HandleResponseHook> = [];

    static fetch(input: RequestInfo, init?: RequestInit): RequestPromise<Response> {
        return createAbortableFetchCall(input, init)
            .then((response) => handleResponse(response, init));
    }

    static get(url: string): RequestPromise<Record<string, any>> {
        const options = {method: 'GET'};
        return createAbortableFetchCall(url, options)
            .then((response) => handleObjectResponse(response, options));
    }

    static post(url: string, data?: Record<string, any> | null | undefined): RequestPromise<Record<string, any>> {
        const options = {
            ...defaultOptions,
            method: 'POST',
            body: data ? JSON.stringify(transformRequestData(data)) : undefined,
        };

        return createAbortableFetchCall(
            url,
            options
        ).then((response) => handleObjectResponse(response, options));
    }

    static put(url: string, data?: Record<string, any> | null | undefined): RequestPromise<Record<string, any>> {
        const options = {
            ...defaultOptions,
            method: 'PUT',
            body: data ? JSON.stringify(transformRequestData(data)) : undefined,
        };

        return createAbortableFetchCall(
            url,
            options
        ).then((response) => handleObjectResponse(response, options));
    }

    static patch(
        url: string,
        data: Array<Record<string, any>> | Record<string, any>
    ): RequestPromise<Array<Record<string, any>> | Record<string, any>> {
        const options = {method: 'PATCH', body: JSON.stringify(transformRequestData(data))};

        return createAbortableFetchCall(url, options)
            .then((response) => handleJsonResponse(response, options));
    }

    static delete(url: string): RequestPromise<Record<string, any>> {
        const options = {method: 'DELETE'};

        return createAbortableFetchCall(url, options)
            .then((response) => handleObjectResponse(response, options));
    }
}
