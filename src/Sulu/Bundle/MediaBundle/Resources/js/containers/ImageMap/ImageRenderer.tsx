import React from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import debounce from 'debounce';
import {CircleSelection, RectangleSelection} from 'sulu-admin-bundle/components';
import symfonyRouting from 'fos-jsrouting/router';
import imageRendererStyles from './imageRenderer.scss';
import type {Hotspot, Value} from './types';
import type {IObservableValue} from 'mobx';
import type {ReactNode} from 'react';

type Props = {
    disabled: boolean,
    locale: IObservableValue<string>,
    onFinish?: () => void,
    onSelectionChange: (index: number, selection: Record<string, any>) => void,
    selectedIndex: number,
    value: Value,
};

const DEBOUNCE_TIME = 200;

interface ImageRendererSelf {
    imageWrapperSize: {height: number, width: number},
    imageWrapperRef: HTMLDivElement | null | undefined,
    readonly imageUrl: string | undefined,
    setImageWrapperSize: () => void,
    setImageWrapperRef: (ref?: HTMLDivElement | null | undefined) => void,
    handleSelectionChange: (data: Record<string, any>) => void,
    getCommonSelectionProps: (hotspot: Hotspot, index: number) => Record<string, any>,
    renderCircleSelection: (hotspot: Hotspot, index: number) => ReactNode,
    renderPointSelection: (hotspot: Hotspot, index: number) => ReactNode,
    renderRectangleSelection: (hotspot: Hotspot, index: number) => ReactNode,
    readonly sortedHotspots: Array<[number, Hotspot]>,
}

const ImageRenderer = extendable(function ImageRenderer(props: Props, self: ImageRendererSelf) {
    const {imageUrl} = self;

    return (
        <div className={imageRendererStyles.imageRenderer}>
            <div className={imageRendererStyles.imageRendererWrapper} ref={self.setImageWrapperRef}>
                {imageUrl &&
                    <img
                        className={imageRendererStyles.image}
                        key={imageUrl}
                        src={imageUrl}
                    />
                }

                {self.sortedHotspots.map(([index, hotspotData]) => {
                    switch (hotspotData.hotspot.type) {
                        case 'circle':
                            return self.renderCircleSelection(hotspotData, index);
                        case 'point':
                            return self.renderPointSelection(hotspotData, index);
                        case 'rectangle':
                            return self.renderRectangleSelection(hotspotData, index);
                        default:
                            throw new Error(`Unexpected hotspot type "${hotspotData.hotspot.type}".`);
                    }
                })}
            </div>
        </div>
    );
}, {
    setup(self) {
        self.setImageWrapperSize = action(() => {
            if (!self.imageWrapperRef) {
                return;
            }

            const {width, height} = self.imageWrapperRef.getBoundingClientRect();

            self.imageWrapperSize = {width, height};
        });

        self.setImageWrapperRef = (ref?: HTMLDivElement | null | undefined) => {
            self.imageWrapperRef = ref;
        };

        self.handleSelectionChange = (data: Record<string, any>) => {
            const {onSelectionChange, selectedIndex} = self.props;

            onSelectionChange(selectedIndex, data);
        };

        self.getCommonSelectionProps = (hotspot: Hotspot, index: number) => {
            const {disabled, onFinish, selectedIndex} = self.props;

            const entries = Object.entries(hotspot.hotspot).filter(([key]) => key !== 'type');
            const value: Record<string, any> | undefined = entries.length !== 0
                ? Object.fromEntries(entries)
                : undefined;

            return {
                containerHeight: self.imageWrapperSize.height,
                containerWidth: self.imageWrapperSize.width,
                disabled: disabled || index !== selectedIndex,
                key: index,
                label: (index + 1).toString(),
                onChange: self.handleSelectionChange,
                onFinish,
                usePercentageValues: true,
                round: false,
                value,
            };
        };

        self.renderCircleSelection = (hotspot: Hotspot, index: number) => {
            return (
                <CircleSelection
                    {...self.getCommonSelectionProps(hotspot, index)}
                    resizable={true}
                    skin="outlined"
                />
            );
        };

        self.renderPointSelection = (hotspot: Hotspot, index: number) => {
            return (
                <CircleSelection
                    {...self.getCommonSelectionProps(hotspot, index)}
                    resizable={false}
                    skin="filled"
                />
            );
        };

        self.renderRectangleSelection = (hotspot: Hotspot, index: number) => {
            return (
                <RectangleSelection
                    {...self.getCommonSelectionProps(hotspot, index)}
                    backdrop={false}
                    minSizeNotification={false}
                />
            );
        };
    },
    methods: {
        imageWrapperSize: {width: 0, height: 0},

        componentDidMount() {
            this.setImageWrapperSize();

            const resizeObserver = new ResizeObserver(
                debounce(() => {
                    this.setImageWrapperSize();
                }, DEBOUNCE_TIME)
            );

            if (!this.imageWrapperRef) {
                return;
            }

            resizeObserver.observe(this.imageWrapperRef);
        },

        get imageUrl(): string | undefined {
            const {value: {imageId}, locale} = this.props;

            if (!imageId) {
                return undefined;
            }

            return symfonyRouting.generate('sulu_media.redirect', {id: imageId, locale: locale.get()});
        },

        get sortedHotspots(): Array<[number, Hotspot]> {
            const {value, selectedIndex} = this.props;

            const hotspots: Array<[number, Hotspot]> = Array.from(toJS(value.hotspots).entries());

            hotspots
                .sort(
                    ([a], [b]) => {
                        if (a === selectedIndex) {
                            return 1;
                        }

                        if (b === selectedIndex) {
                            return -1;
                        }

                        return 0;
                    });

            return hotspots;
        },
    },
});

decorate(ImageRenderer, {
    imageWrapperSize: observable,
    imageUrl: computed,
    sortedHotspots: computed,
});

export default ImageRenderer;
