import React, {Fragment} from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import classNames from 'classnames';
import SingleMediaSelection from '../SingleMediaSelection';
import ImageRenderer from './ImageRenderer';
import HotspotsFormRenderer from './HotspotsFormRenderer';
import imageMapStyles from './imageMap.scss';
import type {Hotspot, Value, RenderHotspotFormCallback} from './types';
import type {Value as ImageValue} from '../SingleMediaSelection/types';
import type {IObservableValue} from 'mobx';

type Props = {
    defaultFormType: string,
    disabled: boolean,
    locale: IObservableValue<string>,
    onChange: (data: Value) => void,
    onFinish?: () => void,
    renderHotspotForm: RenderHotspotFormCallback,
    types: {[key: string]: string},
    valid: boolean,
    value: Value,
};

const MEDIA_TYPES = ['image'];

interface ImageMapSelf {
    selectedIndex: number,
    imageValue: ImageValue,
    handleFinish: () => void,
    handleImageChange: (arg: ImageValue) => void,
    handleSelectionChange: (index: number, selection: Record<string, any>) => void,
    handleHotspotTypeChange: (index: number, type: string) => void,
    handleTypeChange: (index: number, type: string) => void,
    handleHotspotRemove: (index: number) => void,
    handleHotspotSelect: (index: number) => void,
    getDefaultHotspotData: () => Hotspot,
    handleHotspotAdd: () => void,
    readonly currentHotspot: Hotspot | undefined,
}

const ImageMap = extendable(function ImageMap(props: Props, self: ImageMapSelf) {
    const {disabled, locale, onFinish, renderHotspotForm, types, valid, value} = props;

    const imageMapClass = classNames(
        imageMapStyles.imageMap,
        {
            [imageMapStyles.error]: !valid,
        }
    );

    return (
        <Fragment>
            <SingleMediaSelection
                className={!!value.imageId && imageMapStyles.singleItemSelection || undefined}
                disabled={disabled}
                locale={locale}
                onChange={self.handleImageChange}
                types={MEDIA_TYPES}
                valid={valid}
                value={self.imageValue}
            />

            {!!value.imageId &&
                <div className={imageMapClass}>
                    <ImageRenderer
                        disabled={disabled}
                        locale={locale}
                        onFinish={onFinish}
                        onSelectionChange={self.handleSelectionChange}
                        selectedIndex={self.selectedIndex}
                        value={value}
                    />

                    <div className={imageMapStyles.form}>
                        <HotspotsFormRenderer
                            disabled={disabled}
                            onHotspotAdd={self.handleHotspotAdd}
                            onHotspotRemove={self.handleHotspotRemove}
                            onHotspotSelect={self.handleHotspotSelect}
                            onHotspotTypeChange={self.handleHotspotTypeChange}
                            onTypeChange={self.handleTypeChange}
                            selectedIndex={self.selectedIndex}
                            types={types}
                            value={value.hotspots}
                        >
                            {self.currentHotspot
                                ? renderHotspotForm(
                                    self.currentHotspot,
                                    self.currentHotspot.type,
                                    self.selectedIndex
                                )
                                : null
                            }
                        </HotspotsFormRenderer>
                    </div>
                </div>
            }
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        valid: true,
        value: {
            imageId: undefined,
            hotspots: [],
        },
    },
    setup(self) {
        self.handleFinish = () => {
            const {onFinish} = self.props;

            if (onFinish) {
                onFinish();
            }
        };

        self.handleImageChange = ({id}: ImageValue) => {
            const {onChange} = self.props;

            onChange({
                imageId: id,
                hotspots: [],
            });

            self.handleFinish();
        };

        self.handleSelectionChange = (index: number, selection: Record<string, any>) => {
            const {onChange, value} = self.props;

            const hotspots = toJS(value.hotspots);
            hotspots[index].hotspot = {
                ...hotspots[index].hotspot,
                ...selection,
            };

            onChange({
                ...value,
                hotspots,
            });
        };

        self.handleHotspotTypeChange = (index: number, type: string) => {
            const {onChange, value} = self.props;

            const hotspots = toJS(value.hotspots);
            hotspots[index].hotspot = {type};

            onChange({
                ...value,
                hotspots,
            });

            self.handleFinish();
        };

        self.handleTypeChange = (index: number, type: string) => {
            const {onChange, value} = self.props;

            const hotspots = toJS(value.hotspots);
            hotspots[index].type = type;

            onChange({
                ...value,
                hotspots,
            });

            self.handleFinish();
        };

        self.handleHotspotRemove = action((index: number) => {
            const {onChange, value} = self.props;

            onChange({
                ...value,
                hotspots: toJS(value.hotspots).filter((hotspot, hotspotIndex) => hotspotIndex !== index),
            });

            self.handleFinish();

            self.selectedIndex = Math.max(0, self.selectedIndex - 1);
        });

        self.handleHotspotSelect = action((index: number) => {
            self.selectedIndex = index;
        });

        self.getDefaultHotspotData = (): Hotspot => {
            const {defaultFormType} = self.props;

            return {
                hotspot: {
                    type: 'point',
                },
                type: defaultFormType,
            };
        };

        self.handleHotspotAdd = action(() => {
            const {onChange, value} = self.props;

            onChange({
                ...value,
                hotspots: [
                    ...value.hotspots,
                    self.getDefaultHotspotData(),
                ],
            });

            self.handleFinish();

            self.selectedIndex = value.hotspots.length;
        });
    },
    methods: {
        componentDidUpdate() {
            const {value: {imageId}} = this.props;

            if (this.imageValue.id !== imageId) {
                this.imageValue = {
                    displayOption: undefined,
                    id: imageId,
                };
            }
        },

        selectedIndex: 0,

        imageValue: {
            displayOption: undefined,
            id: undefined,
        },

        componentDidMount() {
            const {value: {imageId}, types} = this.props;

            this.imageValue = {
                displayOption: undefined,
                id: imageId,
            };

            if (Object.keys(types).length === 0) {
                throw new Error('There needs to be at least one form type specified!');
            }
        },

        get currentHotspot(): Hotspot | undefined {
            const {value} = this.props;

            return value.hotspots.length ? value.hotspots[this.selectedIndex] : undefined;
        },
    },
});

decorate(ImageMap, {
    selectedIndex: observable,
    imageValue: observable,
    componentDidMount: action,
    componentDidUpdate: action,
    currentHotspot: computed,
});

export default ImageMap;
