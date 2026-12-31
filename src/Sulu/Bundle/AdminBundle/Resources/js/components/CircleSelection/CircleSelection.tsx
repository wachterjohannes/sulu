import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../compat/extendable';
import withContainerSize from '../withContainerSize';
import ModifiableCircle from './ModifiableCircle';
import PositionNormalizer from './normalizers/PositionNormalizer';
import RoundingNormalizer from './normalizers/RoundingNormalizer';
import SizeNormalizer from './normalizers/SizeNormalizer';
import withPercentageValues from './withPercentageValues';
import circleSelectionStyles from './circleSelection.scss';
import type {Normalizer, SelectionData, CircleChange} from './types';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    containerHeight: number,
    containerWidth: number,
    disabled: boolean,
    label?: string,
    maxRadius: number | undefined,
    minRadius: number | undefined,
    onChange: (value?: SelectionData | null | undefined) => void,
    onFinish?: () => void,
    resizable: boolean,
    round: boolean,
    skin: 'filled' | 'outlined',
    usePercentageValues: boolean,
    value: SelectionData | undefined,
};

const RawCircleSelectionComponent = extendable(function RawCircleSelectionComponent(props: Props, self) {
    const {children, disabled, label, onFinish, resizable, skin} = props;
    const {left, top, radius} = self.value;

    const circle = (
        <ModifiableCircle
            disabled={disabled}
            label={label}
            left={left}
            onChange={self.handleCircleChange}
            onDoubleClick={self.handleCircleDoubleClick}
            onFinish={onFinish}
            radius={radius}
            resizable={resizable}
            skin={skin}
            top={top}
        />
    );

    if (children) {
        return (
            <div className={circleSelectionStyles.selection}>
                {children}
                {circle}
            </div>
        );
    }

    return circle;
}, {
    defaultProps: {
        disabled: false,
        maxRadius: undefined,
        minRadius: undefined,
        resizable: true,
        round: true,
        skin: 'outlined',
        usePercentageValues: false,
    },
    setup(self) {
        self.setInitialValue = () => {
            const {containerHeight, containerWidth, onChange, value} = self.props;

            if (!containerHeight || !containerWidth) {
                return;
            }

            if (!value) {
                onChange(self.value);
            }
        };

        self.handleCircleDoubleClick = () => {
            const {onChange, resizable} = self.props;

            if (resizable) {
                onChange(self.maximumSelection);

                return;
            }

            onChange(self.normalize(self.centerSelection(self.value)));
        };

        self.handleCircleChange = (change: CircleChange) => {
            const {value} = self;
            const {onChange} = self.props;

            onChange(self.normalize({
                left: value.left + change.left,
                top: value.top + change.top,
                radius: value.radius + change.radius,
            }));
        };
    },
    methods: {
        get value(): SelectionData {
            const {value} = this.props;

            if (!value) {
                return this.maximumSelection;
            }

            return value;
        },

        componentDidMount() {
            this.setInitialValue();
        },

        get normalizers(): Array<Normalizer> {
            return RawCircleSelectionComponent.createNormalizers(this.props);
        },

        normalize(selection: SelectionData): SelectionData {
            return this.normalizers.reduce((data, normalizer) => normalizer.normalize(data), selection);
        },

        get maximumSelection(): SelectionData {
            const {containerWidth, containerHeight, resizable, value} = this.props;

            const radius = resizable
                ? Math.min(containerWidth, containerHeight) / 2
                : (value && value.radius) || 0;

            return this.normalize(
                this.centerSelection({
                    left: 0,
                    top: 0,
                    radius,
                })
            );
        },

        centerSelection(selection: SelectionData): SelectionData {
            const {containerWidth, containerHeight} = this.props;

            const halfWidth = containerWidth / 2;
            const halfHeight = containerHeight / 2;

            return {
                ...selection,
                left: halfWidth,
                top: halfHeight,
            };
        },
    },
    statics: {
        createNormalizers(props: Props): Array<Normalizer> {
            const {containerWidth, containerHeight, maxRadius, minRadius, round, resizable} = props;

            if (!containerWidth || !containerHeight) {
                return [];
            }

            const normalizers: Array<Normalizer> = [
                new PositionNormalizer(
                    containerWidth,
                    containerHeight
                ),
            ];

            if (resizable) {
                normalizers.push(
                    new SizeNormalizer(
                        containerWidth,
                        containerHeight,
                        maxRadius,
                        minRadius
                    )
                );
            }

            if (round) {
                normalizers.push(new RoundingNormalizer());
            }

            return normalizers;
        },
    },
});

decorate(RawCircleSelectionComponent, {
    value: computed,
    normalizers: computed,
    maximumSelection: computed,
});

const CircleSelectionComponentWithPercentageValues = withPercentageValues(RawCircleSelectionComponent);

const CircleSelectionComponent = extendable(function CircleSelectionComponent(props: Props) {
    return props.usePercentageValues
        ? <CircleSelectionComponentWithPercentageValues {...props} />
        : <RawCircleSelectionComponent {...props} />;
}, {
    alwaysRenders: true,
});

const CircleSelectionComponentWithContainerSize = withContainerSize(
    CircleSelectionComponent,
    circleSelectionStyles.container
);

export default extendable(function CircleSelection(props: Props) {
    return props.children
        ? <CircleSelectionComponentWithContainerSize {...props} />
        : <CircleSelectionComponent {...props} />;
}, {
    alwaysRenders: true,
    defaultProps: {
        containerHeight: 0,
        containerWidth: 0,
        disabled: false,
        maxRadius: undefined,
        minRadius: undefined,
        resizable: true,
        round: true,
        skin: 'outlined',
        usePercentageValues: false,
    },
});
