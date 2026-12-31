import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import Breadcrumb from '../Breadcrumb';

test('Render a Breadcrumb', () => {
    const clickSpy = jest.fn();
    const {container} = render(
        <Breadcrumb onItemClick={clickSpy}>
            <Breadcrumb.Item>
                Crumb 1
            </Breadcrumb.Item>
            <Breadcrumb.Item>
                Crumb 2
            </Breadcrumb.Item>
            <Breadcrumb.Item>
                Crumb 3
            </Breadcrumb.Item>
        </Breadcrumb>
    );
    expect(container).toMatchSnapshot();
});

test('Clicking on a clickable breadcrumb part should call a handler', async() => {
    const user = userEvent.setup();
    const clickSpy = jest.fn();
    const testValue = 2;
    render(
        <Breadcrumb onItemClick={clickSpy}>
            <Breadcrumb.Item>
                Crumb 1
            </Breadcrumb.Item>
            <Breadcrumb.Item value={testValue}>
                Crumb 2
            </Breadcrumb.Item>
            <Breadcrumb.Item>
                Crumb 3
            </Breadcrumb.Item>
        </Breadcrumb>
    );

    const item = screen.getByText('Crumb 2');
    await user.click(item);

    expect(clickSpy).toHaveBeenCalledWith(testValue);
});

test('An extension should be able to override a handler', async() => {
    const user = userEvent.setup();
    const clickSpy = jest.fn();

    const ExtendedBreadcrumb = class extends (Breadcrumb as any) {
        handleItemClick = clickSpy;
    } as unknown as typeof Breadcrumb;

    render(
        <ExtendedBreadcrumb>
            <Breadcrumb.Item value={1}>Crumb 1</Breadcrumb.Item>
            <Breadcrumb.Item>Crumb 2</Breadcrumb.Item>
        </ExtendedBreadcrumb>
    );

    await user.click(screen.getByText('Crumb 1'));

    expect(clickSpy).toHaveBeenCalledWith(1);
});
