import React from 'react';
import {action, decorate, observable, reaction} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Form, Input, Number, Overlay} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {SingleAutoComplete} from 'sulu-admin-bundle/containers';
import SingleSelectionStore from 'sulu-admin-bundle/stores/SingleSelectionStore';
import {MapContainer, Marker, TileLayer} from '../../components/Map';
import locationOverlayStyles from './locationOverlay.scss';
import type {SlippyMap} from '../../components/Map';
import type {Location as LocationValue} from '../../types';

type Props = {
    locale: string | null | undefined,
    onClose: () => void,
    onConfirm: (arg0?: LocationValue | null | undefined) => void,
    open: boolean,
    value: LocationValue | null | undefined,
};

interface LocationOverlaySelf {
    lat: number | null | undefined,
    long: number | null | undefined,
    zoom: number,
    title: string | null | undefined,
    street: string | null | undefined,
    number: string | null | undefined,
    code: string | null | undefined,
    town: string | null | undefined,
    country: string | null | undefined,
    map: SlippyMap | null | undefined,
    geolocatorSelectionStore: SingleSelectionStore<string>,
    updateDataOnGeolocatorSelectDisposer: () => any,
    updateDataOnOpenDisposer: () => any,
    setLeafletMap: (map: SlippyMap) => void,
    updateMapToData: () => void,
    handleConfirm: () => void,
    handleAutoCompleteChange: (data?: Record<string, any> | null) => void,
    handleMapZoom: (event: Record<string, any>) => void,
    handleMarkerDrag: (event: Record<string, any>) => void,
    handleMarkerDragEnd: () => void,
    handleResetLocation: () => void,
    handleTitleChange: (title?: string | null | undefined) => void,
    handleStreetChange: (street?: string | null | undefined) => void,
    handleNumberChange: (number?: string | null | undefined) => void,
    handleCodeChange: (code?: string | null | undefined) => void,
    handleTownChange: (town?: string | null | undefined) => void,
    handleCountryChange: (country?: string | null | undefined) => void,
    handleLatChange: (lat?: number | null | undefined) => void,
    handleLongChange: (long?: number | null | undefined) => void,
    handleZoomChange: (zoom?: number | null | undefined) => void,
}

const LocationOverlay = extendable(function LocationOverlay(props: Props, self: LocationOverlaySelf) {
    const {
        onClose,
        open,
    } = props;

    // enable confirm button if all marker properties are set or no property is set in case of a reset
    const confirmEnabled = (self.lat !== null && self.long !== null)
        || (self.lat === null && self.long === null);

    return (
        <Overlay
            actions={[
                {
                    title: translate('sulu_admin.reset'),
                    onClick: self.handleResetLocation,
                },
            ]}
            confirmDisabled={!confirmEnabled}
            confirmText={translate('sulu_admin.confirm')}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={translate('sulu_location.select_location')}
        >
            <div className={locationOverlayStyles.container}>
                <Form>
                    <Form.Field>
                        <SingleAutoComplete
                            displayProperty="displayTitle"
                            searchProperties={['displayTitle']}
                            selectionStore={self.geolocatorSelectionStore}
                        />
                    </Form.Field>

                    <Form.Field>
                        <MapContainer
                            attributionControl={false}
                            center={[self.lat || 0, self.long || 0]}
                            className={locationOverlayStyles.map}
                            whenCreated={self.setLeafletMap}
                            zoom={self.zoom}
                        >
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <Marker
                                draggable={true}
                                eventHandlers={{
                                    drag: self.handleMarkerDrag,
                                    dragend: self.handleMarkerDragEnd,
                                }}
                                position={[self.lat || 0, self.long || 0]}
                            />
                        </MapContainer>
                    </Form.Field>

                    <Form.Field colSpan={4} label={translate('sulu_location.latitude')} required={true}>
                        <Number onChange={self.handleLatChange} step={0.001} value={self.lat} />
                    </Form.Field>
                    <Form.Field colSpan={4} label={translate('sulu_location.longitude')} required={true}>
                        <Number onChange={self.handleLongChange} step={0.001} value={self.long} />
                    </Form.Field>
                    <Form.Field colSpan={4} label={translate('sulu_location.zoom')} required={true}>
                        <Number max={18} min={0} onChange={self.handleZoomChange} value={self.zoom} />
                    </Form.Field>

                    <Form.Section label={translate('sulu_location.additional_information')}>
                        <Form.Field label={translate('sulu_location.title')}>
                            <Input onChange={self.handleTitleChange} value={self.title} />
                        </Form.Field>
                        <Form.Field colSpan={6} label={translate('sulu_location.street')}>
                            <Input onChange={self.handleStreetChange} value={self.street} />
                        </Form.Field>
                        <Form.Field colSpan={6} label={translate('sulu_location.number')}>
                            <Input onChange={self.handleNumberChange} value={self.number} />
                        </Form.Field>
                        <Form.Field colSpan={6} label={translate('sulu_location.code')}>
                            <Input onChange={self.handleCodeChange} value={self.code} />
                        </Form.Field>
                        <Form.Field colSpan={6} label={translate('sulu_location.town')}>
                            <Input onChange={self.handleTownChange} value={self.town} />
                        </Form.Field>
                        <Form.Field label={translate('sulu_location.country')}>
                            <Input onChange={self.handleCountryChange} value={self.country} />
                        </Form.Field>
                    </Form.Section>
                </Form>
            </div>
        </Overlay>
    );
}, {
    setup(self) {
        self.setLeafletMap = (map: SlippyMap) => {
            map.on('zoomanim', self.handleMapZoom);
            self.map = map;
        };

        self.updateMapToData = () => {
            if (self.map) {
                self.map.setView([self.lat || 0, self.long || 0], self.zoom || 1);
            }
        };

        self.handleConfirm = () => {
            const {onConfirm} = self.props;
            const {title, street, number, code, town, country, lat, long, zoom} = self;

            if (lat === null || lat === undefined || long === null || long === undefined) {
                onConfirm(null);

                return;
            }

            onConfirm({
                title,
                street,
                number,
                code,
                town,
                country,
                lat,
                long,
                zoom,
            });
        };

        self.handleAutoCompleteChange = action((data?: Record<string, any> | null) => {
            if (!data) {
                return;
            }

            self.lat = data.latitude;
            self.long = data.longitude;
            self.updateMapToData();

            self.title = data.displayTitle;
            self.street = data.street;
            self.number = data.number;
            self.code = data.code;
            self.town = data.town;
            self.country = data.country;
        });

        self.handleMapZoom = action((event: Record<string, any>) => {
            self.zoom = event.zoom;
        });

        self.handleMarkerDrag = action((event: Record<string, any>) => {
            self.long = event.latlng.lng;
            self.lat = event.latlng.lat;
        });

        self.handleMarkerDragEnd = action(() => {
            self.updateMapToData();
        });

        self.handleResetLocation = action(() => {
            self.long = null;
            self.lat = null;
            self.zoom = 1;
            self.updateMapToData();

            self.title = null;
            self.street = null;
            self.number = null;
            self.code = null;
            self.town = null;
            self.country = null;
        });

        self.handleTitleChange = action((title?: string | null | undefined) => {
            self.title = title;
        });

        self.handleStreetChange = action((street?: string | null | undefined) => {
            self.street = street;
        });

        self.handleNumberChange = action((number?: string | null | undefined) => {
            self.number = number;
        });

        self.handleCodeChange = action((code?: string | null | undefined) => {
            self.code = code;
        });

        self.handleTownChange = action((town?: string | null | undefined) => {
            self.town = town;
        });

        self.handleCountryChange = action((country?: string | null | undefined) => {
            self.country = country;
        });

        self.handleLatChange = action((lat?: number | null | undefined) => {
            self.lat = lat;
            self.updateMapToData();
        });

        self.handleLongChange = action((long?: number | null | undefined) => {
            self.long = long;
            self.updateMapToData();
        });

        self.handleZoomChange = action((zoom?: number | null | undefined) => {
            self.zoom = zoom || 1;
            self.updateMapToData();
        });

        self.geolocatorSelectionStore = new SingleSelectionStore<string>(
            'geolocator_locations',
            undefined,
            self.props.locale ? observable.box(self.props.locale) : undefined
        );

        self.updateDataOnGeolocatorSelectDisposer = reaction(
            () => self.geolocatorSelectionStore.item,
            self.handleAutoCompleteChange
        );

        self.updateDataOnOpenDisposer = reaction(() => self.props.open, (newOpenValue) => {
            if (newOpenValue === true) {
                self.lat = self.props.value ? self.props.value.lat : null;
                self.long = self.props.value ? self.props.value.long : null;
                self.zoom = self.props.value ? self.props.value.zoom : 1;
                self.updateMapToData();

                self.title = self.props.value ? self.props.value.title : null;
                self.street = self.props.value ? self.props.value.street : null;
                self.number = self.props.value ? self.props.value.number : null;
                self.code = self.props.value ? self.props.value.code : null;
                self.town = self.props.value ? self.props.value.town : null;
                self.country = self.props.value ? self.props.value.country : null;
            }
        }, {fireImmediately: true});
    },
    methods: {
        componentWillUnmount() {
            this.updateDataOnGeolocatorSelectDisposer();
            this.updateDataOnOpenDisposer();
        },
    },
});

decorate(LocationOverlay, {
    lat: observable,
    long: observable,
    zoom: observable,
    title: observable,
    street: observable,
    number: observable,
    code: observable,
    town: observable,
    country: observable,
});

export default LocationOverlay;
