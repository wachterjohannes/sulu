import leaflet from 'leaflet';

jest.mock('@original/leaflet', () => jest.requireActual('leaflet'), {virtual: true});
jest.mock('../../components/Map/images/marker-icon.png', () => 'icon.png', {virtual: true});
jest.mock('../../components/Map/images/marker-icon-2x.png', () => 'icon-2x.png', {virtual: true});
jest.mock('../../components/Map/images/marker-shadow.png', () => 'shadow.png', {virtual: true});

test('Use the marker images of the build for the markers of extensions', () => {
    expect(jest.requireActual('../leaflet')).toBe(leaflet);

    const icon = new leaflet.Icon.Default();
    expect(icon.createIcon()).toHaveAttribute('src', 'icon.png');
    expect(icon.createShadow()?.getAttribute('src')).toEqual('shadow.png');
});
