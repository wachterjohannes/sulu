/**
 * Places the children of an element in columns, always at the top of the shortest column. Moved elements are animated
 * and new ones fade in. Behaves like the library "masonry-layout" with its options "gutter" and "transitionDuration".
 */
type Item = {
    element: HTMLElement,
    moveTo: (x: number, y: number) => void,
    place: (x: number, y: number) => void,
    reveal: () => void,
};

export type Masonry = {
    /** Places and reveals new elements after the others */
    appended: (elements: Array<HTMLElement>) => void,
    destroy: () => void,
    layout: () => void,
    /** Places and reveals new elements before the others */
    prepended: (elements: Array<HTMLElement>) => void,
    /** Uses the current children of the container for the next layout */
    reloadItems: () => void,
};

const RESIZE_DELAY = 100;

const parse = (value: string) => parseFloat(value) || 0;

const getOuterSize = (element: HTMLElement) => {
    const style = getComputedStyle(element);

    return {
        height: (parse(style.height) || element.offsetHeight) + parse(style.marginTop) + parse(style.marginBottom),
        width: (parse(style.width) || element.offsetWidth) + parse(style.marginLeft) + parse(style.marginRight),
    };
};

const createItem = (element: HTMLElement, transitionDuration: number): Item => {
    const {style} = element;
    const running = new Set<string>();
    let transitioning = false;
    let settle: (() => void) | undefined;

    const handleTransitionEnd = ({propertyName, target}: TransitionEvent) => {
        if (target !== element) {
            return;
        }

        const isOwnProperty = running.delete(propertyName);
        if (!running.size) {
            style.transitionProperty = style.transitionDuration = style.transitionDelay = '';
            element.removeEventListener('transitionend', handleTransitionEnd);
            transitioning = false;
        }

        if (isOwnProperty) {
            style.removeProperty(propertyName);
        }

        if (propertyName === 'transform' && settle) {
            settle();
            settle = undefined;
        }
    };

    const transition = (styles: {opacity?: string, transform: string}) => {
        Object.keys(styles).forEach((property) => running.add(property));

        // changing the transitioned properties during a transition would let the element jump
        if (!transitioning) {
            style.transitionProperty = 'opacity, transform';
            style.transitionDuration = transitionDuration + 'ms';
            style.transitionDelay = '0ms';
            element.addEventListener('transitionend', handleTransitionEnd);
        }

        Object.assign(style, styles);
        transitioning = true;
    };

    const place = (x: number, y: number) => {
        style.left = x + 'px';
        style.top = y + 'px';
    };

    style.position = 'absolute';

    return {
        element,
        moveTo: (x, y) => {
            const {left, top} = getComputedStyle(element);
            const deltaX = x - parse(left);
            const deltaY = y - parse(top);

            if (!deltaX && !deltaY && !transitioning) {
                place(x, y);

                return;
            }

            settle = () => place(x, y);
            transition({transform: 'translate3d(' + deltaX + 'px, ' + deltaY + 'px, 0)'});
        },
        place,
        reveal: () => {
            Object.assign(style, {opacity: '0', transform: 'scale(0.001)'});
            // starts the transition from these values
            element.getBoundingClientRect();
            transition({opacity: '1', transform: 'scale(1)'});
        },
    };
};

export default function createMasonry(container: HTMLElement, gutter: number, transitionDuration: number): Masonry {
    const getChildren = () => Array.from(container.children) as Array<HTMLElement>;
    const createItems = (elements: Array<HTMLElement>) => {
        return elements.map((element) => createItem(element, transitionDuration));
    };

    let items = createItems(getChildren());
    let containerWidth = 0;
    let columnWidth = 0;
    let columnHeights: Array<number> = [];
    let resizeTimeout: ReturnType<typeof setTimeout> | undefined;

    const getContainerWidth = () => parse(getComputedStyle(container).width) || container.offsetWidth;

    const measure = () => {
        containerWidth = getContainerWidth();
        columnWidth = ((items[0] && getOuterSize(items[0].element).width) || containerWidth) + gutter;

        // a column which misses less than a pixel still fits
        const width = containerWidth + gutter;
        const excess = columnWidth - width % columnWidth;
        const columns = Math[excess && excess < 1 ? 'round' : 'floor'](width / columnWidth);
        columnHeights = new Array(Math.max(columns, 1)).fill(0);
    };

    const layoutItems = (items: Array<Item>, method: 'moveTo' | 'place') => {
        // reads all sizes before the first element is moved
        items.map(({element, [method]: position}) => {
            const {height, width} = getOuterSize(element);
            const remainder = width % columnWidth;
            const span = Math.min(
                Math[remainder && remainder < 1 ? 'round' : 'ceil'](width / columnWidth),
                columnHeights.length
            );

            // the heights at which an element of this width fits, for each possible first column
            const tops = span < 2
                ? columnHeights
                : columnHeights.slice(span - 1).map((_, index) => {
                    return Math.max(...columnHeights.slice(index, index + span));
                });
            const top = Math.min(...tops);
            const column = tops.indexOf(top);

            columnHeights.fill(top + height, column, column + span);

            return () => position(columnWidth * column, top);
        }).forEach((position) => position());

        container.style.height = Math.max(...columnHeights) + 'px';
    };

    const layout = () => {
        measure();
        layoutItems(items, 'moveTo');
    };

    const handleResize = () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (getContainerWidth() !== containerWidth) {
                layout();
            }
        }, RESIZE_DELAY);
    };

    container.style.position = 'relative';
    window.addEventListener('resize', handleResize);
    measure();
    layoutItems(items, 'place');

    return {
        appended: (elements) => {
            const appendedItems = createItems(elements);
            items = [...items, ...appendedItems];
            layoutItems(appendedItems, 'place');
            appendedItems.forEach((item) => item.reveal());
        },
        destroy: () => {
            clearTimeout(resizeTimeout);
            window.removeEventListener('resize', handleResize);
        },
        layout,
        prepended: (elements) => {
            const previousItems = items;
            const prependedItems = createItems(elements);
            items = [...prependedItems, ...items];
            measure();
            layoutItems(prependedItems, 'place');
            prependedItems.forEach((item) => item.reveal());
            layoutItems(previousItems, 'moveTo');
        },
        reloadItems: () => {
            items = createItems(getChildren());
        },
    };
}
