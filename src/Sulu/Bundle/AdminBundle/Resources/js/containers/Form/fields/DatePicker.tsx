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
    },
});

decorate(DatePicker, {
    format: computed,
});

export default DatePicker;
