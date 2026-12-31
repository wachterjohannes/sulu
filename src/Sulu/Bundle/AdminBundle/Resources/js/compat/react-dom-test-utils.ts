/**
 * "react-dom/test-utils" is an alias for this file. Tests written for React 17 do not set IS_REACT_ACT_ENVIRONMENT, and
 * the production build of React 19 has no "act".
 */
import * as React from '@original/react';
import {unstable_batchedUpdates} from './react-dom';

const environment: any = globalThis;

export const act: any = (callback: any) => {
    if (!React.act) {
        return unstable_batchedUpdates(callback);
    }

    const previous = environment.IS_REACT_ACT_ENVIRONMENT;
    const restore = () => {
        environment.IS_REACT_ACT_ENVIRONMENT = previous;
    };
    environment.IS_REACT_ACT_ENVIRONMENT = true;
    let isAsync = false;
    try {
        const result: any = React.act(() => {
            const value = callback();
            isAsync = !!value && typeof value.then === 'function';

            return value;
        });

        return !isAsync ? result : {
            then(resolve: any, reject: any) {
                result.then(
                    (value: any) => {
                        restore();
                        resolve(value);
                    },
                    (error: any) => {
                        restore();
                        reject(error);
                    }
                );
            },
        };
    } finally {
        if (!isAsync) {
            restore();
        }
    }
};
