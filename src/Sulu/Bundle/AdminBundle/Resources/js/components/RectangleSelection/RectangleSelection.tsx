import React, {useLayoutEffect} from 'react';
import {extendable} from '../../compat/extendable';
import withContainerSize from '../withContainerSize';
import ModifiableRectangle from './ModifiableRectangle';
import PositionNormalizer from './normalizers/PositionNormalizer';
import RatioNormalizer from './normalizers/RatioNormalizer';
import RoundingNormalizer from './normalizers/RoundingNormalizer';
import SizeNormalizer from './normalizers/SizeNormalizer';
import withPercentageValues from './withPercentageValues';
import rectangleSelectionStyles from './rectangleSelection.scss';
import type {Normalizer, RectangleChange, SelectionData} from './types';
import type {ReactNode} from 'react';

type Props = {
    backdrop: boolean,
    children?: ReactNode,
    containerHeight: number,
    containerWidth: number,
    disabled: boolean,
    label?: string,
    minHeight: number | undefined,
    minSizeNotification: boolean,
    minWidth: number | undefined,
    onChange: (s?: SelectionData | null | undefined) => void,
    onFinish?: () => void,
    round: boolean,
    usePercentageValues: boolean,
    value: SelectionData | undefined,
};

const defaultProps = {
    backdrop: true,
    disabled: false,
    minHeight: undefined,
    minSizeNotification: true,
    minWidth: undefined,
    round: true,
    usePercentageValues: false,
};

function createNormalizers(props: Props): Array<Normalizer> {
    const {
        containerWidth,
        containerHeight,
        minWidth,
        minHeight,
        round,
    } = props;

    if (!containerWidth || !containerHeight) {
        return [];
    }

    const normalizers: Normalizer[] = [
        new SizeNormalizer(
            containerWidth,
            containerHeight,
            minWidth,
            minHeight
        ),
    ];

    if (minWidth && minHeight) {
        // It's important that the RatioNormalizer is added before the PositionNormalizer, because it may alter the
        // width and height of the selection and the PositionNormalizer needs the final calculated width and height
        // to correctly calculate all valid positions
        normalizers.push(
            new RatioNormalizer(
                containerWidth,
                containerHeight,
                minWidth,
                minHeight
            )
        );
    }

    normalizers.push(
        new PositionNormalizer(
            containerWidth,
            containerHeight
        )
    );

    if (round) {
        normalizers.push(new RoundingNormalizer());
    }

    return normalizers;
}

function normalize(props: Props, selection: SelectionData): SelectionData {
    return createNormalizers(props).reduce((data, normalizer) => normalizer.normalize(data), selection);
}

function getMaximumSelection(props: Props): SelectionData {
    const {containerWidth, containerHeight} = props;

    const selection = normalize(props, {
        width: containerWidth,
        height: containerHeight,
        left: 0,
        top: 0,
    });

    if (selection.width < containerWidth) {
        selection.left = (containerWidth / 2) - (selection.width / 2);
    }

    if (selection.height < containerHeight) {
        selection.top = (containerHeight / 2) - (selection.height / 2);
    }

    return normalize(props, selection);
}

const RawRectangleSelectionComponent = extendable(function RawRectangleSelectionComponent(props: Props) {
    const {
        backdrop,
        children,
        containerHeight,
        containerWidth,
        disabled,
        label,
        minHeight,
        minSizeNotification,
        minWidth,
        onChange,
        onFinish,
    } = props;
    const value = props.value || getMaximumSelection(props);
    const {height, left, top, width} = value;

    useLayoutEffect(() => {
        if (containerHeight && containerWidth && !props.value) {
            onChange(value);
        }
    }, []);

    const handleRectangleDoubleClick = () => {
        onChange(getMaximumSelection(props));
    };

    const handleRectangleChange = (change: RectangleChange) => {
        onChange(normalize(props, {
            left: left + change.left,
            top: top + change.top,
            height: height + change.height,
            width: width + change.width,
        }));
    };

    let backdropSize = 0;
    if (backdrop && containerHeight && containerWidth) {
        backdropSize = Math.max(containerHeight, containerWidth);
    }

    const minSizeReached = minSizeNotification && height <= (minHeight || 0) && width <= (minWidth || 0);

    const rectangle = (
        <ModifiableRectangle
            backdropSize={backdropSize}
            disabled={disabled}
            height={height}
            label={label}
            left={left}
            minSizeReached={minSizeReached}
            onChange={handleRectangleChange}
            onDoubleClick={handleRectangleDoubleClick}
            onFinish={onFinish}
            top={top}
            width={width}
        />
    );

    if (children) {
        return (
            <div className={rectangleSelectionStyles.selection}>
                {children}
                {rectangle}
            </div>
        );
    }

    return rectangle;
}, {defaultProps});

const RectangleSelectionComponentWithPercentageValues = withPercentageValues(RawRectangleSelectionComponent);

const RectangleSelectionComponent = extendable(function RectangleSelectionComponent(props: Props) {
    if (props.usePercentageValues) {
        return <RectangleSelectionComponentWithPercentageValues {...props} />;
    }

    return <RawRectangleSelectionComponent {...props} />;
});

const RectangleSelectionComponentWithContainerSize = withContainerSize(
    RectangleSelectionComponent,
    rectangleSelectionStyles.container
);

export default extendable(function RectangleSelection(props: Props) {
    if (props.children) {
        return <RectangleSelectionComponentWithContainerSize {...props} />;
    }

    return <RectangleSelectionComponent {...props} />;
}, {
    defaultProps: {
        ...defaultProps,
        containerHeight: 0,
        containerWidth: 0,
    },
});
