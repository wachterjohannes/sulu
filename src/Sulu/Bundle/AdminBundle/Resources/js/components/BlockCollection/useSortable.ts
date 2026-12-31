import {useLayoutEffect, useRef} from 'react';
import type {RefObject} from 'react';

type Options = {
    /** Selector for the element inside of an item which has to be used to drag it. */
    handle: string,
    /** Is added to the copy of the item which follows the mouse. */
    helperClass?: string,
    /** Selector for the children of the container which can be sorted, all of them by default. */
    item?: string,
    /** The dragged item can not leave the visible part of the container by more than half of its height. */
    lockToContainerEdges?: boolean,
    /** The indexes are positions in the list of all sortable children. */
    onSortEnd?: (indexes: {newIndex: number, oldIndex: number}) => void,
};

const TRANSITION_DURATION = 300;
const SCROLL_INTERVAL = 5;
const SCROLL_ACCELERATION = 10;
const FIELDS = 'input, textarea, select, canvas, [contenteditable]';

const containers = new WeakSet<Node>();

const getPageY = (event: MouseEvent | TouchEvent): number => {
    const touches = 'touches' in event ? event.touches : undefined;
    const changedTouches = 'changedTouches' in event ? event.changedTouches : undefined;
    const position = touches?.[0] || changedTouches?.[0] || event as MouseEvent;

    return position.pageY;
};

const isInteractive = (target: Element) =>
    /^(INPUT|TEXTAREA|SELECT|OPTION|BUTTON)$/.test(target.tagName) || !!target.closest('[contenteditable="true"]');

/** Returns the scrollable element around the container, or the container itself if only the window scrolls. */
const getScrollContainer = (container: HTMLElement): HTMLElement => {
    for (let element: HTMLElement | null = container; element; element = element.parentElement) {
        const {overflow, overflowX, overflowY} = window.getComputedStyle(element);
        if (/auto|scroll/.test(overflow + overflowX + overflowY)) {
            return element;
        }
    }

    return container;
};

const cloneItem = (item: HTMLElement): HTMLElement => {
    const clone = item.cloneNode(true) as HTMLElement;
    const fields = item.querySelectorAll<HTMLInputElement>(FIELDS);

    clone.querySelectorAll<HTMLInputElement>(FIELDS).forEach((field, index) => {
        const original: Element = fields[index];

        if (field.type !== 'file') {
            field.value = fields[index].value;
        }

        // otherwise the copy would uncheck the original
        if (field.type === 'radio' && field.name) {
            field.name = `__sortableClone__${field.name}`;
        }

        if (original instanceof HTMLCanvasElement && original.width > 0 && original.height > 0) {
            (field as Element as HTMLCanvasElement).getContext('2d')?.drawImage(original, 0, 0);
        }
    });

    return clone;
};

const startSorting = (
    event: MouseEvent | TouchEvent,
    container: HTMLElement,
    items: Array<HTMLElement>,
    oldIndex: number,
    {helperClass, lockToContainerEdges}: Options,
    onEnd: (newIndex: number) => void
): (() => void) => {
    const item = items[oldIndex];
    const style = window.getComputedStyle(item);
    const [marginTop, marginLeft] = [parseFloat(style.marginTop) || 0, parseFloat(style.marginLeft) || 0];
    const margin = Math.max(marginTop, parseFloat(style.marginBottom) || 0);
    const {offsetHeight: height, offsetWidth: width} = item;
    const rect = item.getBoundingClientRect();
    // the positions of the items are only read once, because moving them would change the result
    const positions = items.map(({offsetHeight, offsetTop}) => ({height: offsetHeight, top: offsetTop}));

    const scrollContainer = getScrollContainer(container);
    const scrollRect = scrollContainer.getBoundingClientRect();
    const minTranslate = scrollRect.top - rect.top - height / 2;
    const maxTranslate = scrollRect.top + scrollRect.height - rect.top - height / 2;

    const initialPageY = getPageY(event);
    const initialScroll = scrollContainer.scrollTop;
    const initialWindowScroll = window.pageYOffset;

    let newIndex = oldIndex;
    let translate = 0;
    let scrollInterval: ReturnType<typeof setInterval> | undefined;

    const helper = document.body.appendChild(cloneItem(item));
    Object.assign(helper.style, {
        boxSizing: 'border-box',
        height: `${height}px`,
        left: `${rect.left - marginLeft}px`,
        pointerEvents: 'none',
        position: 'fixed',
        top: `${rect.top - marginTop}px`,
        width: `${width}px`,
    });
    if (helperClass) {
        helper.classList.add(...helperClass.split(' '));
    }
    Object.assign(item.style, {opacity: 0, visibility: 'hidden'});

    const moveItems = () => {
        const top = positions[oldIndex].top + translate
            + scrollContainer.scrollTop - initialScroll
            + window.pageYOffset - initialWindowScroll;
        let firstIndex: number | undefined;
        let lastIndex: number | undefined;

        items.forEach((element, index) => {
            if (index === oldIndex) {
                return;
            }

            const position = positions[index];
            const offset = Math.min(height, position.height) / 2;
            let distance = 0;

            if (index > oldIndex && top + offset >= position.top) {
                distance = -(height + margin);
                lastIndex = index;
            } else if (index < oldIndex && top <= position.top + offset) {
                distance = height + margin;
                firstIndex = firstIndex ?? index;
            }

            element.style.transitionDuration = `${TRANSITION_DURATION}ms`;
            element.style.transform = `translate3d(0px,${distance}px,0)`;
        });

        newIndex = lastIndex ?? firstIndex ?? oldIndex;
    };

    const scroll = () => {
        clearInterval(scrollInterval);

        const {clientHeight, scrollHeight, scrollTop} = scrollContainer;
        const below = translate - (maxTranslate - height / 2);
        const above = minTranslate + height / 2 - translate;
        let speed = 0;

        if (below >= 0 && scrollHeight - scrollTop - clientHeight !== 0) {
            speed = SCROLL_ACCELERATION * below / height;
        } else if (above >= 0 && scrollTop !== 0) {
            speed = -SCROLL_ACCELERATION * above / height;
        } else {
            return;
        }

        scrollInterval = setInterval(() => {
            scrollContainer.scrollTop += speed;
            translate += speed;
            moveItems();
        }, SCROLL_INTERVAL);
    };

    const handleMove = (event: MouseEvent | TouchEvent) => {
        if (event.cancelable) {
            event.preventDefault();
        }

        translate = getPageY(event) - initialPageY - (window.pageYOffset - initialWindowScroll);
        if (lockToContainerEdges) {
            translate = Math.max(minTranslate, Math.min(maxTranslate, translate));
        }
        helper.style.transform = `translate3d(0px,${translate}px,0)`;

        moveItems();
        scroll();
    };

    const stop = () => {
        listenerNode.removeEventListener('touchmove', handleMove);
        listenerNode.removeEventListener('mousemove', handleMove);
        ['touchend', 'touchcancel', 'mouseup'].forEach((name) => listenerNode.removeEventListener(name, handleEnd));
        clearInterval(scrollInterval);
        helper.remove();
        Object.assign(item.style, {opacity: '', visibility: ''});
        items.forEach((element) => Object.assign(element.style, {transform: '', transitionDuration: ''}));
    };

    const handleEnd = () => {
        stop();
        onEnd(newIndex);
    };

    // touch events are always dispatched on the element on which they have started
    const listenerNode: any = 'touches' in event ? event.target : window;
    listenerNode.addEventListener('touchmove', handleMove);
    listenerNode.addEventListener('mousemove', handleMove);
    ['touchend', 'touchcancel', 'mouseup'].forEach((name) => listenerNode.addEventListener(name, handleEnd));

    return stop;
};

/**
 * Allows to sort the children of the container vertically by dragging their handles. A container can be part of an item
 * of another container.
 */
export default function useSortable(containerRef: RefObject<HTMLElement | null>, options: Options) {
    const optionsRef = useRef(options);
    optionsRef.current = options;

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        let stop: (() => void) | undefined;

        const handleStart = (event: MouseEvent | TouchEvent) => {
            const {handle, item = '*'} = optionsRef.current;
            const target = event.target as HTMLElement;

            if (stop || ('button' in event && event.button === 2) || isInteractive(target)) {
                return;
            }

            // the closest container is responsible, the event also reaches the containers around it
            let element: HTMLElement | null = target;
            while (element && element.parentElement && !containers.has(element.parentElement)) {
                element = element.parentElement;
            }

            const items = Array.from(container.children).filter((child) => child.matches(item)) as Array<HTMLElement>;
            const index = element && element.parentElement === container ? items.indexOf(element) : -1;
            if (index === -1 || !element?.contains(target.closest(handle))) {
                return;
            }

            stop = startSorting(event, container, items, index, optionsRef.current, (newIndex) => {
                stop = undefined;
                optionsRef.current.onSortEnd?.({newIndex, oldIndex: index});
            });
        };

        containers.add(container);
        container.addEventListener('mousedown', handleStart);
        container.addEventListener('touchstart', handleStart);

        return () => {
            stop?.();
            containers.delete(container);
            container.removeEventListener('mousedown', handleStart);
            container.removeEventListener('touchstart', handleStart);
        };
    }, [containerRef]);
}
