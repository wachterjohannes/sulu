import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import NumberComponent from '../../../components/Number';
import type {FieldTypeProps} from '../types';

interface NumberSelf {
    readonly min: number | null | undefined,
    readonly max: number | null | undefined,
    readonly step: number | null | undefined,
    handleBlur: () => void,
}

const Number = extendable(function Number(props: FieldTypeProps<number | null | undefined>, self: NumberSelf) {
    const {dataPath, disabled, error, onChange, value} = props;

    return (
        <NumberComponent
            disabled={!!disabled}
            id={dataPath}
            max={self.max}
            min={self.min}
            onBlur={self.handleBlur}
            onChange={onChange as (value: number | null | undefined) => void}
            step={self.step}
            valid={!error}
            value={value}
        />
    );
}, {
    setup(self) {
        self.handleBlur = () => {
            self.props.onFinish();
        };
    },
    methods: {
        get min(): number | null | undefined {
            const {schemaOptions} = this.props;
            return schemaOptions.min ? parseFloat(String(schemaOptions.min.value)) : undefined;
        },

        get max(): number | null | undefined {
            const {schemaOptions} = this.props;
            return schemaOptions.max ? parseFloat(String(schemaOptions.max.value)) : undefined;
        },

        get step(): number | null | undefined {
            const {schemaOptions} = this.props;
            return schemaOptions.step ? parseFloat(String(schemaOptions.step.value)) : undefined;
        },
    },
});

decorate(Number, {
    min: computed,
    max: computed,
    step: computed,
});

export default Number;
