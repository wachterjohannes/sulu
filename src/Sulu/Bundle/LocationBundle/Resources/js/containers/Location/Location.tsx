import React from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {CroppedText, Icon} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import equals from 'fast-deep-equal';
import classNames from 'classnames';
import {MapContainer, Marker, TileLayer, Tooltip} from '../../components/Map';
import locationStyles from './location.scss';
import LocationOverlay from './LocationOverlay';
import type {SlippyMap} from '../../components/Map';
import type {Location as LocationValue} from '../../types';

type Props = {
    disabled: boolean,
    locale: string,
    onChange: (value?: LocationValue | null | undefined) => void,
    value: LocationValue | null | undefined,
};

interface LocationSelf {
    overlayOpen: boolean,
    map: SlippyMap | null | undefined,
    readonly label: string,
    readonly hasAdditionalInformation: boolean,
    setLeafletMap: (map: SlippyMap) => void,
    handleEditButtonClick: () => void,
    handleOverlayConfirm: (newValue?: LocationValue | null | undefined) => void,
    handleOverlayClose: () => void,
}

const Location = extendable(function Location(props: Props, self: LocationSelf) {
    const {
        disabled,
        value,
        locale,
    } = props;

    const locationClass = classNames(
        locationStyles.locationContainer,
        {
            [locationStyles.disabled]: disabled,
        }
    );

    return (
        <div className={locationClass}>
            <div className={locationStyles.locationHeader}>
                <button
                    className={locationStyles.locationHeaderButton}
                    onClick={self.handleEditButtonClick}
                    type="button"
                >
                    <Icon name="su-map-pin" />
                </button>
                <div className={locationStyles.locationHeaderLabel}>
                    <CroppedText>{self.label}</CroppedText>
                </div>
            </div>
            {value &&
                <MapContainer
                    attributionControl={false}
                    center={[value.lat, value.long]}
                    className={locationStyles.locationMap}
                    doubleClickZoom={false}
                    dragging={false}
                    keyboard={false}
                    scrollWheelZoom={false}
                    tap={false}
                    whenCreated={self.setLeafletMap}
                    zoom={value.zoom}
                    zoomControl={false}
                >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker interactive={false} position={[value.lat, value.long]}>
                        {self.hasAdditionalInformation &&
                            <Tooltip className={locationStyles.locationMapTooltip} permanent={true}>
                                <div><b>{value.title}</b></div>
                                <div>{value.street} {value.number}</div>
                                <div>{value.code} {value.town}</div>
                                <div>{value.country}</div>
                            </Tooltip>
                        }
                    </Marker>
                </MapContainer>
            }
            <LocationOverlay
                locale={locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                value={value}
            />
        </div>
    );
}, {
    setup(self) {
        self.setLeafletMap = (map: SlippyMap) => {
            self.map = map;
        };

        self.handleEditButtonClick = action(() => {
            self.overlayOpen = true;
        });

        self.handleOverlayConfirm = action((newValue?: LocationValue | null | undefined) => {
            self.overlayOpen = false;
            self.props.onChange(newValue);
        });

        self.handleOverlayClose = action(() => {
            self.overlayOpen = false;
        });
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const prevValue = toJS(prevProps.value);
            const newValue = toJS(this.props.value);

            if (!equals(prevValue, newValue) && newValue && this.map) {
                this.map.setView([newValue.lat || 0, newValue.long || 0], newValue.zoom || 1);
            }
        },

        overlayOpen: false,

        get label(): string {
            const {value} = this.props;

            if (value) {
                return translate('sulu_location.latitude') + ': ' + value.lat + ', '
                    + translate('sulu_location.longitude') + ': ' + value.long + ', '
                    + translate('sulu_location.zoom') + ': ' + value.zoom;
            }

            return translate('sulu_location.select_location');
        },

        get hasAdditionalInformation(): boolean {
            const {value} = this.props;

            if (!value) {
                return false;
            }

            return !!(value.code || value.country || value.number || value.street || value.title || value.town);
        },
    },
});

decorate(Location, {
    overlayOpen: observable,
    label: computed,
    hasAdditionalInformation: computed,
});

export default Location;
