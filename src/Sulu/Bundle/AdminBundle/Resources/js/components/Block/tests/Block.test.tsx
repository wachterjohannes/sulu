import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import log from 'loglevel';
import Block from '../Block';
import type {ActionConfig} from '../types';

jest.mock('loglevel', () => ({
    warn: jest.fn(),
}));

jest.mock('../../../utils/Translator');

test('Render an expanded block with multiple types', () => {
    const {container} = render(
        <Block
            activeType="type1"
            expanded={true}
            handle={<span>Test</span>}
            icons={['su-eye', 'su-people']}
            onCollapse={jest.fn()}
            onExpand={jest.fn()}
            onSettingsClick={jest.fn()}
            types={{'type1': 'Type1', 'type2': 'Type2'}}
        >
            Some block content
        </Block>
    );

    expect(container).toMatchSnapshot();
});

test('Render an block without handle or collapse or expand button', () => {
    const {container} = render(
        <Block expanded={true}>
            Some block content
        </Block>
    );
    expect(container).toMatchSnapshot();
});

test('Render a selected block', () => {
    const {container} = render(
        <Block expanded={false} selected={true}>
            Some block content
        </Block>
    );
    expect(container).toMatchSnapshot();
});

test('Render a collapsed block', () => {
    const {container} = render(
        <Block expanded={false} icons={['su-eye', 'su-people']} onCollapse={jest.fn()} onExpand={jest.fn()}>
            Some block content
        </Block>
    );
    expect(container).toMatchSnapshot();
});

test('Do not show type dropdown if only a single type is passed', () => {
    const {container} = render(
        <Block expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()} types={{'type': 'Type'}}>
            Some block content
        </Block>
    );

    // eslint-disable-next-line testing-library/no-container
    const elements = container.getElementsByClassName('select');

    expect(elements).toHaveLength(0);
});

test('Do not show action icon if no actions prop has been passed', () => {
    render(
        <Block expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()} types={{'type': 'Type'}}>
            Some block content
        </Block>
    );

    expect(screen.queryByLabelText('su-more-circle')).not.toBeInTheDocument();
});

test('Do not show action icon if an empty actions prop has been passed', () => {
    render(
        <Block actions={[]} expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()} types={{'type': 'Type'}}>
            Some block content
        </Block>
    );

    expect(screen.queryByLabelText('su-more-circle')).not.toBeInTheDocument();
});

test('Do not show settings icon if no onSettingsClick prop has been passed', () => {
    render(
        <Block expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()} types={{'type': 'Type'}}>
            Some block content
        </Block>
    );

    expect(screen.queryByLabelText('su-cog')).not.toBeInTheDocument();
});

test('Show settings icon and call onSettingsClick if the prop has been passed', async() => {
    const user = userEvent.setup();
    const settingsClickSpy = jest.fn();
    render(
        <Block
            expanded={true}
            onCollapse={jest.fn()}
            onExpand={jest.fn()}
            onSettingsClick={settingsClickSpy}
            types={{'type': 'Type'}}
        >
            Some block content
        </Block>
    );

    await user.click(screen.getByLabelText('su-cog'));

    expect(settingsClickSpy).toHaveBeenCalledTimes(1);
});

test('Clicking on a collapsed block should call the onExpand callback', async() => {
    const user = userEvent.setup();
    const expandSpy = jest.fn();
    render(<Block onCollapse={jest.fn()} onExpand={expandSpy}>Block content</Block>);

    await user.click(screen.getByRole('switch'));

    expect(expandSpy).toHaveBeenCalledTimes(1);
});

test('Clicking on a expanded block should not call the onExpand callback', async() => {
    const user = userEvent.setup();
    const expandSpy = jest.fn();
    render(<Block expanded={true} onCollapse={jest.fn()} onExpand={expandSpy}>Block content</Block>);

    await user.click(screen.getByRole('switch'));

    expect(expandSpy).not.toHaveBeenCalled();
});

test('Clicking the close icon in an expanded block should collapse it', async() => {
    const user = userEvent.setup();
    const collapseSpy = jest.fn();
    render(<Block expanded={true} onCollapse={collapseSpy} onExpand={jest.fn()}>Block content</Block>);

    const closeIcon = screen.getByLabelText('su-collapse-vertical');
    expect(closeIcon).toBeInTheDocument();

    await user.click(closeIcon);

    expect(collapseSpy).toHaveBeenCalledTimes(1);
});

test('Clicking the action icon should open a popover that displays the given actions', async() => {
    const user = userEvent.setup();
    const actions: Array<ActionConfig> = [
        {
            type: 'button',
            icon: 'su-test-1',
            label: 'Test Action 1',
            onClick: jest.fn(),
        },
        {
            type: 'divider',
        },
        {
            type: 'button',
            icon: 'su-test-2',
            label: 'Test Action 2',
            onClick: jest.fn(),
        },
        {
            type: 'button',
            icon: 'su-test-3',
            label: 'Test Action 3',
            onClick: jest.fn(),
        },
    ];
    const {container} = render(
        <Block actions={actions} expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()}>Block content</Block>
    );
    const icon = screen.getByLabelText('su-more-circle');

    expect(screen.queryByText(/Test Action 1/)).not.toBeInTheDocument();
    expect(icon).toBeInTheDocument();

    await user.click(icon);

    expect(screen.getByText(/Test Action 1/)).toBeInTheDocument();
    expect(container).toMatchSnapshot();
});

test('Clicking an action in the action popover should fire the respective callback', async() => {
    const user = userEvent.setup();
    const onActionClickSpy = jest.fn();
    const actions: Array<ActionConfig> = [
        {
            type: 'button',
            icon: 'su-test-1',
            label: 'Test Action 1',
            onClick: onActionClickSpy,
        },
    ];
    render(
        <Block actions={actions} expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()}>Block content</Block>
    );

    const icon = screen.getByLabelText('su-more-circle');

    await user.click(icon);
    expect(onActionClickSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', {name: /Test Action 1/}));
    expect(onActionClickSpy).toHaveBeenCalledWith();
});

test('Render remove action if deprecated onRemove prop is set', async() => {
    const user = userEvent.setup();
    const removeSpy = jest.fn();
    render(
        <Block expanded={true} onCollapse={jest.fn()} onExpand={jest.fn()} onRemove={removeSpy}>Block content</Block>
    );
    expect(log.warn).toHaveBeenCalledWith(
        expect.stringContaining('The "onRemove" prop of the "Block" component is deprecated')
    );

    const actionIcon = screen.getByLabelText('su-more-circle');
    expect(actionIcon).toBeInTheDocument();
    await user.click(actionIcon);

    const removeIcon = screen.getByLabelText('su-trash-alt');
    expect(removeIcon).toBeInTheDocument();
    await user.click(removeIcon);

    expect(removeSpy).toHaveBeenCalledTimes(1);
});

test('Changing the type should call the onTypeChange callback', async() => {
    const user = userEvent.setup();
    const typeChangeSpy = jest.fn();
    const types = {
        type1: 'Type 1',
        type2: 'Type 2',
    };

    render(
        <Block
            activeType="type1"
            expanded={true}
            onCollapse={jest.fn()}
            onExpand={jest.fn()}
            onTypeChange={typeChangeSpy}
            types={types}
        >
            Block content
        </Block>
    );

    const selectButton = screen.getByText('Type 1');
    await user.click(selectButton);

    const typeButton = screen.getByText('Type 2');
    await user.click(typeButton);

    expect(typeChangeSpy).toHaveBeenCalledWith('type2');
    expect(typeChangeSpy).toHaveBeenCalledTimes(1);
});

test('An extension should be able to override a handler', async() => {
    const user = userEvent.setup();
    const collapseSpy = jest.fn();
    const extendedCollapseSpy = jest.fn();

    class ExtendedBlock extends (Block as any) {
        handleCollapse = extendedCollapseSpy;
    }
    const ExtendedBlockComponent = ExtendedBlock as unknown as typeof Block;

    render(
        <ExtendedBlockComponent expanded={true} onCollapse={collapseSpy} onExpand={jest.fn()}>
            Block content
        </ExtendedBlockComponent>
    );

    await user.click(screen.getByLabelText('su-collapse-vertical'));

    expect(extendedCollapseSpy).toHaveBeenCalledTimes(1);
    expect(collapseSpy).not.toHaveBeenCalled();
});
