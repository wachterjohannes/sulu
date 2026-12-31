/* eslint-disable jest-dom/prefer-to-have-style -- toHaveStyle needs getComputedStyle, which is mocked here */
import createMasonry from '../createMasonry';

const GUTTER = 30;

let sizes: Map<Element, {height?: number, width: number}>;
let container: HTMLElement;

// jsdom does not calculate a layout
const originalGetComputedStyle = window.getComputedStyle;

beforeEach(() => {
    jest.useFakeTimers();
    sizes = new Map();
    container = document.createElement('ul');
    document.body.appendChild(container);
    sizes.set(container, {width: 550});

    window.getComputedStyle = ((element: HTMLElement) => ({
        height: (sizes.get(element)?.height || 0) + 'px',
        left: element.style.left,
        marginBottom: element.style.marginBottom,
        marginLeft: '',
        marginRight: '',
        marginTop: '',
        top: element.style.top,
        width: (sizes.get(element)?.width || 0) + 'px',
    })) as unknown as typeof window.getComputedStyle;
});

afterEach(() => {
    jest.useRealTimers();
    container.remove();
    window.getComputedStyle = originalGetComputedStyle;
});

const addItem = (height: number, before: Element | null = null, width = 260) => {
    const item = document.createElement('li');
    item.style.marginBottom = GUTTER + 'px';
    sizes.set(item, {height, width});
    container.insertBefore(item, before);

    return item;
};

const endTransition = (element: HTMLElement, propertyName: string) => {
    element.dispatchEvent(Object.assign(new Event('transitionend'), {propertyName}));
};

const getPosition = ({style}: HTMLElement) => [style.left, style.top];

test('Place the items at the top of the shortest column', () => {
    const items = [addItem(100), addItem(50), addItem(70), addItem(20)];
    createMasonry(container, GUTTER, 250);

    expect(items.map(getPosition)).toEqual([['0px', '0px'], ['290px', '0px'], ['290px', '80px'], ['0px', '130px']]);
    expect(items[0].style.position).toBe('absolute');
    expect(items[3].style.transform).toBe('');
    expect(container.style.position).toBe('relative');
    expect(container.style.height).toBe('180px');
});

test('Place items which need multiple columns', () => {
    const items = [addItem(100), addItem(50, null, 550), addItem(10)];
    createMasonry(container, GUTTER, 250);

    expect(items.map(getPosition)).toEqual([['0px', '0px'], ['0px', '130px'], ['0px', '210px']]);
});

test('Reveal appended items', () => {
    addItem(100);
    const masonry = createMasonry(container, GUTTER, 250);

    const item = addItem(50);
    masonry.appended([item]);

    expect(getPosition(item)).toEqual(['290px', '0px']);
    expect(item.style.opacity).toBe('1');
    expect(item.style.transform).toBe('scale(1)');
    expect(item.style.transitionDuration).toBe('250ms');

    endTransition(item, 'opacity');
    expect(item.style.transitionDuration).toBe('250ms');
    endTransition(item, 'transform');

    expect(item.style.opacity).toBe('');
    expect(item.style.transform).toBe('');
    expect(item.style.transitionDuration).toBe('');
});

test('Move the existing items with a transition if another one is prepended', () => {
    const item = addItem(100);
    const masonry = createMasonry(container, GUTTER, 250);

    const prependedItem = addItem(50, item);
    masonry.prepended([prependedItem]);

    expect(getPosition(prependedItem)).toEqual(['0px', '0px']);
    expect(getPosition(item)).toEqual(['0px', '0px']);
    expect(item.style.transform).toBe('translate3d(290px, 0px, 0)');

    endTransition(item, 'transform');
    expect(getPosition(item)).toEqual(['290px', '0px']);
    expect(item.style.transform).toBe('');
});

test('Update the layout after the container was resized', () => {
    addItem(100);
    const item = addItem(50);
    const masonry = createMasonry(container, GUTTER, 250);

    window.dispatchEvent(new Event('resize'));
    jest.advanceTimersByTime(100);
    expect(item.style.transform).toBe('');

    sizes.set(container, {width: 300});
    window.dispatchEvent(new Event('resize'));
    jest.advanceTimersByTime(99);
    expect(item.style.transform).toBe('');
    jest.advanceTimersByTime(1);
    expect(item.style.transform).toBe('translate3d(-290px, 130px, 0)');

    masonry.destroy();
    sizes.set(container, {width: 550});
    window.dispatchEvent(new Event('resize'));
    jest.advanceTimersByTime(100);
    expect(item.style.transform).toBe('translate3d(-290px, 130px, 0)');
});
