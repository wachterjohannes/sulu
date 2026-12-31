import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../compat/extendable';
import {buildHocDisplayName} from '../../utils/react';
import type {ComponentType} from 'react';
import type {SelectionData} from './types';

type Props = {
    containerHeight: number,
    containerWidth: number,
    maxRadius: number | undefined,
    minRadius: number | undefined,
    onChange: (value?: SelectionData | null | undefined) => void,
    usePercentageValues: boolean,
    value: SelectionData | undefined,
};

export default function withPercentageValues(Component: ComponentType<any>) {
    const WithPercentageValuesComponent = extendable(function WithPercentageValuesComponent(props: Props, self) {
        if (!props.usePercentageValues) {
            return <Component {...props} />;
        }

        return (
            <Component
                {...props}
                maxRadius={self.transformedMaxRadius}
                minRadius={self.transformedMinRadius}
                onChange={self.handleChange}
                value={self.transformedValue}
            />
        );
    }, {
        defaultProps: {
            maxRadius: undefined,
            minRadius: undefined,
            usePercentageValues: false,
        },
        setup(self) {
            self.wrappedComponent = Component;

            self.handleChange = (value?: SelectionData | null | undefined) => {
                const {containerHeight, containerWidth, onChange} = self.props;

                onChange(value && {
                    ...value,
                    left: value.left / containerWidth,
                    top: value.top / containerHeight,
                    radius: value.radius / containerWidth,
                });
            };
        },
        methods: {
            get transformedMaxRadius(): number | undefined {
                const {containerWidth, maxRadius} = this.props;

                return maxRadius && maxRadius * containerWidth;
            },

            get transformedMinRadius(): number | undefined {
                const {containerWidth, minRadius} = this.props;

                return minRadius && minRadius * containerWidth;
            },

            get transformedValue(): SelectionData | undefined {
                const {containerHeight, containerWidth, value} = this.props;

                return value && {
                    ...value,
                    left: value.left * containerWidth,
                    top: value.top * containerHeight,
                    radius: value.radius * containerWidth,
                };
            },
        },
    });

    decorate(WithPercentageValuesComponent, {
        transformedMaxRadius: computed,
        transformedMinRadius: computed,
        transformedValue: computed,
    });

    WithPercentageValuesComponent.displayName = buildHocDisplayName('withPercentageValues', Component);

    return WithPercentageValuesComponent;
}
