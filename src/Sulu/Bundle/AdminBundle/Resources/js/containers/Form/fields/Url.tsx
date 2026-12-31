import React from 'react';
import {extendable} from '../../../compat/extendable';
import UrlComponent from '../../../components/Url';
import {getOption, getRequiredOption} from '../../../services/optionValidator';
import {getSchemaOption, getSchemaOptionNames} from './schemaOptions';
import type {FieldTypeProps} from '../../../types';
import type {SchemaOptions} from '../types';

interface UrlSelf {
    handleBlur: () => void,
}

function getDefaults(schemaOptions: SchemaOptions | undefined): Record<string, unknown> {
    const defaults: Record<string, unknown> = {};

    for (const {name, value} of getSchemaOption(schemaOptions, 'defaults', 'array') || []) {
        defaults[name] = value;
    }

    return defaults;
}

export default extendable(function Url(props: FieldTypeProps<string | null | undefined>, self: UrlSelf) {
    const {
        dataPath,
        disabled,
        error,
        onChange,
        schemaOptions,
        value,
    } = props;

    const defaults = getDefaults(schemaOptions);
    const protocols = getSchemaOptionNames(schemaOptions, 'schemes');

    return (
        <UrlComponent
            defaultProtocol={defaults.scheme ? getOption(defaults, 'scheme', 'string') : protocols?.[0]}
            disabled={!!disabled}
            id={dataPath}
            onBlur={self.handleBlur}
            onChange={onChange}
            protocols={protocols}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleBlur = () => {
            self.props.onFinish();
        };

        const {onChange, schemaOptions, value} = self.props;

        const defaults = getDefaults(schemaOptions);

        if (value || !('specific_part' in defaults)) {
            return;
        }

        if (!('scheme' in defaults)) {
            throw new Error('It is not allowed to set a default URL without a scheme!');
        }

        onChange(
            getRequiredOption(defaults, 'scheme', 'string') + getRequiredOption(defaults, 'specific_part', 'string'),
            {isDefaultValue: true}
        );
    },
});
