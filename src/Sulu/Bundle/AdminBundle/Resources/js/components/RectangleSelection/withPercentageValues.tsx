import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../compat/extendable';
import {buildHocDisplayName} from '../../utils/react';
import type {ComponentType} from 'react';
import type {SelectionData} from './types';

type Props = {
    containerHeight: number,
    containerWidth: number,
    minHeight: number | undefined,
    minWidth: number | undefined,
    onChange: (value?: SelectionData | null | undefined) => void,
    value: SelectionData | undefined,
};

interface WithPercentageValuesSelf {
    handleChange: (value?: SelectionData | null | undefined) => void,
    props: Props,
    transformedMinHeight: number | undefined,
    transformedMinWidth: number | undefined,
    transformedValue: SelectionData | undefined,
}

export default function withPercentageValues(Component: ComponentType<any>) {
    const WithPercentageValuesComponent = extendable(function WithPercentageValuesComponent(
        props: Props,
        self: WithPercentageValuesSelf
    ) {
        return (
            <Component
                {...props}
                minHeight={self.transformedMinHeight}
                minWidth={self.transformedMinWidth}
                onChange={self.handleChange}
                value={self.transformedValue}
            />
        );
    }, {
        defaultProps: {
            minHeight: undefined,
            minWidth: undefined,
        },
        methods: {
            get transformedMinHeight(): number | undefined {
                const {containerHeight, minHeight} = this.props;

                return minHeight && minHeight * containerHeight;
            },

            get transformedMinWidth(): number | undefined {
                const {containerWidth, minWidth} = this.props;

                return minWidth && minWidth * containerWidth;
            },

            get transformedValue(): SelectionData | undefined {
                const {containerHeight, containerWidth, value} = this.props;

                return value && {
                    ...value,
                    left: value.left * containerWidth,
                    top: value.top * containerHeight,
                    width: value.width * containerWidth,
                    height: value.height * containerHeight,
                };
            },
        },
        setup(self) {
            self.handleChange = (value?: SelectionData | null | undefined) => {
                const {containerHeight, containerWidth, onChange} = self.props;

                onChange(value && {
                    ...value,
                    left: value.left / containerWidth,
                    top: value.top / containerHeight,
                    width: value.width / containerWidth,
                    height: value.height / containerHeight,
                });
            };
        },
    });

    decorate(WithPercentageValuesComponent, {
        transformedMinHeight: computed,
        transformedMinWidth: computed,
        transformedValue: computed,
    });

    WithPercentageValuesComponent.displayName = buildHocDisplayName('withPercentageValues', Component);

    return WithPercentageValuesComponent;
}
