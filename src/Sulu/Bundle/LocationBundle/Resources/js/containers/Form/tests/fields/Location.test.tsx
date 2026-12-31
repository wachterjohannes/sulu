import React from 'react';
import {observable} from 'mobx';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fieldTypeDefaultProps from 'sulu-admin-bundle/utils/TestHelper/fieldTypeDefaultProps';
import {Location} from '../../../../containers/Form';

let mockLocationOverlayProps: Record<string, any> = {};
let mockMapContainerProps: Array<Record<string, any>> = [];
let mockLocationOverlayConfirmValue;

const mockReact = require('react');

jest.mock('sulu-admin-bundle/utils/Translator');

jest.mock('../../../../components/Map', () => ({
    MapContainer: jest.fn((props) => {
        mockMapContainerProps.push(props);

        return mockReact.createElement('div', {'data-testid': 'map-container'}, props.children);
    }),
    Marker: jest.fn((props) => mockReact.createElement('div', {'data-testid': 'marker'}, props.children)),
    TileLayer: jest.fn(() => mockReact.createElement('div', {'data-testid': 'tile-layer'})),
    Tooltip: jest.fn((props) => mockReact.createElement('div', {'data-testid': 'tooltip'}, props.children)),
}));

jest.mock('../../../../containers/Location/LocationOverlay', () => jest.fn((props) => {
    mockLocationOverlayProps = props;

    return props.open
        ? mockReact.createElement(
            'div',
            {'aria-label': 'location', role: 'dialog'},
            mockReact.createElement(
                'button',
                {onClick: () => props.onConfirm(mockLocationOverlayConfirmValue), type: 'button'},
                'confirm location'
            )
        )
        : null;
}));

beforeEach(() => {
    mockLocationOverlayProps = {};
    mockMapContainerProps = [];
    mockLocationOverlayConfirmValue = undefined;
});

function createFormInspector(): any {
    return {
        locale: observable.box('en'),
    };
}

function getLocationData() {
    return {
        code: 'code-123',
        country: undefined,
        lat: 22,
        long: 33,
        number: undefined,
        street: 'street-123',
        title: 'title-123',
        town: 'town-123',
        zoom: 5,
    };
}

test('Pass props correctly to Location component', () => {
    const locationData = getLocationData();

    render(
        <Location
            {...fieldTypeDefaultProps}
            disabled={true}
            formInspector={createFormInspector()}
            value={locationData}
        />
    );

    expect(screen.getAllByText(/sulu_location\.latitude: 22/).length).toBeGreaterThan(0);
    expect(mockMapContainerProps[0]).toEqual(expect.objectContaining({
        center: [22, 33],
        dragging: false,
        zoom: 5,
    }));
    expect(mockLocationOverlayProps.value).toBe(locationData);
});

test('Call onChange and onFinish when onChange callback of Location component is fired', async() => {
    const user = userEvent.setup();
    const newLocation = getLocationData();
    mockLocationOverlayConfirmValue = newLocation;
    const changeSpy = jest.fn();
    const finishSpy = jest.fn();

    render(
        <Location
            {...fieldTypeDefaultProps}
            disabled={true}
            formInspector={createFormInspector()}
            onChange={changeSpy}
            onFinish={finishSpy}
        />
    );

    await user.click(screen.getByRole('button', {name: /su-map-pin/}));

    await user.click(screen.getByRole('button', {name: 'confirm location'}));

    expect(changeSpy).toHaveBeenCalledWith(newLocation);
    expect(finishSpy).toHaveBeenCalledWith();
});

test('Should call a member overridden by a subclass of Location', async() => {
    const user = userEvent.setup();
    mockLocationOverlayConfirmValue = getLocationData();
    const spy = jest.fn();
    class CustomLocation extends Location {
        handleChange = spy;
    }

    render(<CustomLocation {...fieldTypeDefaultProps} formInspector={createFormInspector()} value={undefined} />);
    await user.click(screen.getByRole('button', {name: /su-map-pin/}));
    await user.click(screen.getByRole('button', {name: 'confirm location'}));

    expect(spy).toHaveBeenCalledWith(getLocationData());
});
