import {useEffect, useRef} from 'react';
import type {MouseEvent as ReactMouseEvent} from 'react';

/** Returns a "mousedown" handler, which calls the callback until the mouse button is released. */
export default function useDrag<T extends ReactMouseEvent | MouseEvent>(onDrag: (event: T | MouseEvent) => void) {
    const onDragRef = useRef(onDrag);
    onDragRef.current = onDrag;
    const stopRef = useRef<() => void>(undefined);

    useEffect(() => () => stopRef.current?.(), []);

    return (event: T) => {
        const handleMouseMove = (event: MouseEvent) => onDragRef.current(event);
        const stop = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', stop);
        };

        stopRef.current?.();
        stopRef.current = stop;
        onDrag(event);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', stop);
    };
}
