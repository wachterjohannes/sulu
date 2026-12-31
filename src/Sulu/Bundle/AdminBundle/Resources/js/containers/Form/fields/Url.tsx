import React from 'react';
import {isArrayLike} from 'mobx';
import {extendable} from '../../../compat/extendable';
import UrlComponent from '../../../components/Url';
import type {FieldTypeProps} from '../../../types';

interface UrlSelf {
    handleBlur: () => void,
}

export default extendable(function Url(props: FieldTypeProps<string | null | undefined>, self: UrlSelf) {
    const {
        dataPath,
        disabled,
        error,
        onChange,
        schemaOptions: {
            defaults: {
                value: defaults = [],
            } = {},
            schemes: {
                value: unvalidatedSchemes = undefined,
            } = {},
        } = {},
        value,
    } = props;

    let protocols: Array<string> | undefined = undefined;

    if (unvalidatedSchemes) {
        if (!isArrayLike(unvalidatedSchemes)) {
            throw new Error('The "schemes" schema option must be an array!');
        }
        const schemes = unvalidatedSchemes;

        if (schemes.length === 0) {
            throw new Error('The "schemes" schema option must contain some values!');
        }

        protocols = schemes.map((scheme) => {
            if (typeof scheme.name !== 'string') {
                throw new Error(
                    'Every schema in the "schemes" schemaOption must contain a string string name'
                );
            }
            return scheme.name;
        });
    }

    if (!isArrayLike(defaults)) {
        throw new Error('The "defaults" schema option must be an array!');
    }

    let defaultProtocol: string | undefined = protocols ? protocols[0] : undefined;
    const defaultScheme = defaults.find((defaultOption) => defaultOption.name === 'scheme');

    if (defaultScheme && defaultScheme.value) {
        if (typeof defaultScheme.value !== 'string') {
            throw new Error('The "scheme" value of the "defaults" schema option must be a string!');
        }

        defaultProtocol = defaultScheme.value;
    }

    return (
        <UrlComponent
            defaultProtocol={defaultProtocol}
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
    setup(self) {
        self.handleBlur = () => {
            self.props.onFinish();
        };

        const {
            onChange,
            schemaOptions: {
                defaults: {
                    value: unvalidatedDefaults,
                } = {},
            } = {},
            value,
        } = self.props;

        if (unvalidatedDefaults !== undefined && !isArrayLike(unvalidatedDefaults)) {
            throw new Error('The "defaults" schema option must be an array!');
        }
        const defaults = unvalidatedDefaults;

        const defaultSchemeOption = defaults && defaults.find((defaultOption) => defaultOption.name === 'scheme');
        const defaultSpecificPartOption = defaults && defaults.find(
            (defaultOption) => defaultOption.name === 'specific_part'
        );

        if (value || !defaultSpecificPartOption) {
            return;
        }

        if (!defaultSchemeOption) {
            throw new Error('It is not allowed to set a default URL without a scheme!');
        }

        if (typeof defaultSchemeOption.value !== 'string') {
            throw new Error('The "scheme" default must be a string if set!');
        }

        if (typeof defaultSpecificPartOption.value !== 'string') {
            throw new Error('The "specific_part" default must be a string if set!');
        }

        onChange(defaultSchemeOption.value + defaultSpecificPartOption.value, {isDefaultValue: true});
    },
});
