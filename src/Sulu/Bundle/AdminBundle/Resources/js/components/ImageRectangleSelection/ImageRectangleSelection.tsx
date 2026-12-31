import {action, computed, decorate, observable} from 'mobx';
import log from 'loglevel';
import React from 'react';
import {extendable} from '../../compat/extendable';
import RectangleSelection from '../RectangleSelection';
import withContainerSize from '../withContainerSize';
import imageRectangleSelectionStyles from './imageRectangleSelection.scss';
import type {SelectionData} from '../RectangleSelection';

type Props = {
    containerHeight: number,
    containerWidth: number,
    image: string,
    minHeight?: number,
    minWidth?: number,
    onChange: (s?: SelectionData | null | undefined) => void,
    value?: SelectionData | null | undefined,
};

type Convert = (value: number) => number;

interface ImageRectangleSelectionSelf {
    handleRectangleSelectionChange: (data?: SelectionData | null | undefined) => void,
    image: HTMLImageElement,
    imageFillsContainerHeight: () => boolean,
    imageLoaded: boolean,
    naturalDataToScaled: (data: SelectionData) => SelectionData,
    naturalHorizontalToScaled: Convert,
    naturalVerticalToScaled: Convert,
    scaledDataToNatural: (data: SelectionData) => SelectionData,
    scaledHorizontalToNatural: Convert,
    readonly scaledImageHeight: number,
    readonly scaledImageWidth: number,
    readonly scaledMinDimensions: {height?: number, width?: number},
    readonly scaledMinHeight?: number,
    readonly scaledMinWidth?: number,
    scaledVerticalToNatural: Convert,
}

const ImageRectangleSelection = extendable(function ImageRectangleSelection(
    {containerHeight, containerWidth, image, value}: Props,
    self: ImageRectangleSelectionSelf
) {
    if (!self.imageLoaded || !containerWidth || !containerHeight) {
        return null;
    }

    return (
        <RectangleSelection
            minHeight={self.scaledMinHeight}
            minWidth={self.scaledMinWidth}
            onChange={self.handleRectangleSelectionChange}
            round={false}
            value={value ? self.naturalDataToScaled(value) : undefined}
        >
            <img height={self.scaledImageHeight} src={image} width={self.scaledImageWidth} />
        </RectangleSelection>
    );
}, {
    setup(self) {
        self.naturalHorizontalToScaled = (h) => Math.max(h * self.scaledImageWidth / self.image.naturalWidth, 0);
        self.scaledHorizontalToNatural = (h) => {
            return Math.min(h * self.image.naturalWidth / self.scaledImageWidth, self.image.naturalWidth);
        };
        self.naturalVerticalToScaled = (v) => Math.max(v * self.scaledImageHeight / self.image.naturalHeight, 0);
        self.scaledVerticalToNatural = (v) => {
            return Math.min(v * self.image.naturalHeight / self.scaledImageHeight, self.image.naturalHeight);
        };

        self.handleRectangleSelectionChange = (data) => {
            self.props.onChange(data ? self.scaledDataToNatural(data) : undefined);
        };

        self.image = new Image();
        self.image.onload = action(() => {
            self.imageLoaded = true;
        });
        self.image.onerror = () => log.error('Failed to preload image "' + self.props.image + '"');
        self.image.src = self.props.image;
    },
    methods: {
        imageLoaded: false,

        naturalDataToScaled(data: SelectionData): SelectionData {
            return {
                width: this.naturalHorizontalToScaled(data.width),
                height: this.naturalVerticalToScaled(data.height),
                left: this.naturalHorizontalToScaled(data.left),
                top: this.naturalVerticalToScaled(data.top),
            };
        },

        scaledDataToNatural(data: SelectionData): SelectionData {
            return {
                width: this.scaledHorizontalToNatural(data.width),
                height: this.scaledVerticalToNatural(data.height),
                left: this.scaledHorizontalToNatural(data.left),
                top: this.scaledVerticalToNatural(data.top),
            };
        },

        get scaledImageHeight(): number {
            return this.imageFillsContainerHeight()
                ? Math.min(this.image.naturalHeight, this.props.containerHeight)
                : this.scaledImageWidth * this.image.naturalHeight / this.image.naturalWidth;
        },

        get scaledImageWidth(): number {
            return this.imageFillsContainerHeight()
                ? this.scaledImageHeight * this.image.naturalWidth / this.image.naturalHeight
                : Math.min(this.image.naturalWidth, this.props.containerWidth);
        },

        imageFillsContainerHeight(): boolean {
            return this.image.naturalHeight / this.image.naturalWidth
                > this.props.containerHeight / this.props.containerWidth;
        },

        get scaledMinDimensions(): {height?: number, width?: number} {
            const {minHeight, minWidth, containerHeight, containerWidth} = this.props;

            let height = minHeight ? this.naturalVerticalToScaled(minHeight) : undefined;
            let width = minWidth ? this.naturalHorizontalToScaled(minWidth) : undefined;

            if (height && height > containerHeight) {
                height = containerHeight;
                width = minWidth && minHeight ? height * minWidth / minHeight : undefined;
            }

            if (width && width > containerWidth) {
                width = containerWidth;
                height = minHeight && minWidth ? width * minHeight / minWidth : undefined;
            }

            return {width, height};
        },

        get scaledMinWidth(): number | undefined {
            return this.scaledMinDimensions.width;
        },

        get scaledMinHeight(): number | undefined {
            return this.scaledMinDimensions.height;
        },
    },
});

decorate(ImageRectangleSelection, {
    imageLoaded: observable,
    scaledImageHeight: computed,
    scaledImageWidth: computed,
    scaledMinDimensions: computed,
    scaledMinHeight: computed,
    scaledMinWidth: computed,
});

export {
    ImageRectangleSelection,
};

export default withContainerSize(ImageRectangleSelection, imageRectangleSelectionStyles.container);
