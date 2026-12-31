import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import DatePickerComponent from '../../../components/DatePicker';
import {formatDate, parseDate} from '../../../utils/Date';
import type {FieldTypeProps} from '../../../types';

function createStringValue(value: Date | null | undefined, format: string) {
    if (!value) {
        return undefined;
    }

    return formatDate(value, format);
}

function getValue(value: string | null | undefined, format: string): Date | null | undefined {
    if (!value) {
        return undefined;
    }

    return parseDate(value, format);
}

interface DatePickerSelf {
    readonly format: 'YYYY-MM-DDTHH:mm:ss' | 'YYYY-MM-DD' | 'HH:mm:ss',
    readonly getMinDate: (() => Date) | undefined,
    handleChange: (value?: Date | null | undefined) => void,
}

const DatePicker = extendable(function DatePicker(
    props: FieldTypeProps<string | null | undefined>,
    self: DatePickerSelf
) {
    const {dataPath, disabled, error, fieldTypeOptions, value} = props;
    const {dateFormat, timeFormat} = fieldTypeOptions;

    if (dateFormat === undefined || timeFormat === undefined) {
        throw new Error('The "dateFormat" and "timeFormat" fieldTypeOption have to be set!');
    }

    const options: {dateFormat?: false, timeFormat?: any} = {};

    if (timeFormat) {
        options.timeFormat = timeFormat;
    }

    if (!dateFormat) {
        options.dateFormat = false;
    }

    return (
        <DatePickerComponent
            disabled={!!disabled}
            getMinDate={self.getMinDate}
            id={dataPath}
            onChange={self.handleChange}
            options={options}
            valid={!error}
            value={getValue(value, self.format)}
        />
    );
}, {
    setup(self) {
        self.handleChange = (value?: Date | null | undefined) => {
            const {onChange, onFinish} = self.props;
            const stringValue = createStringValue(value, self.format);

            onChange(stringValue);
            onFinish();
        };
    },
    methods: {
        get format(): 'YYYY-MM-DDTHH:mm:ss' | 'YYYY-MM-DD' | 'HH:mm:ss' {
            const {fieldTypeOptions} = this.props;
            const {dateFormat, timeFormat} = fieldTypeOptions;

            if (dateFormat && timeFormat) {
                return 'YYYY-MM-DDTHH:mm:ss';
            }

            if (dateFormat) {
                return 'YYYY-MM-DD';
            }

            return 'HH:mm:ss';
        },

        get getMinDate(): (() => Date) | undefined {
            const {schemaOptions} = this.props;
            const min = schemaOptions.min ? schemaOptions.min.value : undefined;

            if (min === undefined) {
                return undefined;
            }

            if (min !== 'now') {
                throw new Error('The "min" param of a date field only supports the value "now"!');
            }

            return () => new Date();
        },
    },
});

decorate(DatePicker, {
    format: computed,
    getMinDate: computed,
});

export default DatePicker;
