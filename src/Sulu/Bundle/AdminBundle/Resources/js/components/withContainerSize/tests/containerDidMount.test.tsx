import {act, render} from '@testing-library/react';
import React from 'react';
import withContainerSize from '../withContainerSize';

test('The component should know the size of the container when containerDidMount is called', () => {
    jest.useFakeTimers();
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
    const spy = jest.fn();

    class Component extends React.PureComponent<any> {
        containerDidMount = () => {
            spy(this.props.containerWidth);
        };
        render() {
            return <h1>Component</h1>;
        }
    }
    const WithSizeComponent = withContainerSize(Component);
    render(<WithSizeComponent />);

    act(() => {
        jest.runAllTimers();
    });

    expect(spy.mock.calls).toEqual([[500]]);
    jest.useRealTimers();
});
