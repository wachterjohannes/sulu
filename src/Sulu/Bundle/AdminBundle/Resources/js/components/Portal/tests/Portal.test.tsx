import React from 'react';
import {render} from '@testing-library/react';
import {Portal as OriginalPortal} from 'react-portal';
import Portal from '../Portal';

test.each([
    ['the own implementation', Portal],
    ['react-portal', OriginalPortal],
])('Render the children at the end of the body with %s', (name, Component: any) => {
    const mounted: Array<string | null> = [];
    const Child = ({text}: {text: string}) => {
        const ref = React.useRef<HTMLParagraphElement>(null);
        React.useLayoutEffect(() => {
            mounted.push(document.body.contains(ref.current) ? text : null);
        }, [text]);

        return <p ref={ref}>{text}</p>;
    };

    const {container, rerender, unmount} = render(<div><Component><Child text="first" /></Component></div>);
    expect(document.body.innerHTML).toBe('<div><div></div></div><div><p>first</p></div>');

    const portalElement = document.body.lastChild;
    rerender(<div><Component><Child text="second" /></Component><Component>Another</Component></div>);
    expect(document.body.innerHTML).toBe('<div><div></div></div><div><p>second</p></div><div>Another</div>');
    expect(document.body.children[1]).toBe(portalElement);

    rerender(<div><Component><Child text="second" /></Component></div>);
    expect(document.body.children).toHaveLength(2);
    expect(mounted).toEqual(['first', 'second']);

    unmount();
    expect(document.body.contains(portalElement)).toBe(false);
    expect(container).toBeEmptyDOMElement();
});
