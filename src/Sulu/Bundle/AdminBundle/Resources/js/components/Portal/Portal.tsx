import {useLayoutEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import type {ReactNode} from 'react';

/**
 * Renders its children into an own element at the end of the body. The element already has to exist during the
 * rendering, so that the elements of nested portals are in the same order as their components.
 */
export default function Portal({children}: {children?: ReactNode}) {
    const [element] = useState(() => document.body.appendChild(document.createElement('div')));

    useLayoutEffect(() => {
        // React runs the effect again for the same element in the strict mode
        if (!element.isConnected) {
            document.body.appendChild(element);
        }

        return () => element.remove();
    }, [element]);

    return createPortal(children, element);
}
