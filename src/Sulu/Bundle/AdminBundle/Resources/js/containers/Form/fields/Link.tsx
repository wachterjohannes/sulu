import React from 'react';
import {observable} from 'mobx';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import {assertOptionType} from '../../../services/optionValidator';
import userStore from '../../../stores/userStore';
import LinkContainer from '../../Link/Link';
import {getSchemaOptionNames} from './schemaOptions';
import type {FieldTypeProps} from '../types';
import type {LinkValue} from '../../Link/types';

export default extendable(function Link(props: FieldTypeProps<LinkValue | null | undefined>) {
    const {
        disabled,
        formInspector,
        onChange,
        onFinish,
        value,
        schemaOptions,
    } = props;

    const getBooleanOption = (name: string) => {
        const value = schemaOptions[name]?.value ?? undefined;
        assertOptionType(name, value, 'boolean');

        return value;
    };

    const getDeprecatedOption = (name: string) => {
        const value = getBooleanOption(name);

        if (value !== undefined) {
            log.warn(
                'The "' + name + '" schema option is deprecated since version 2.5 and will be removed. ' +
                'Use the "enable_attributes" option instead.'
            );
        }

        return !!value;
    };

    const enableAttributes = getBooleanOption('enable_attributes');

    const locale = formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);

    return (
        <LinkContainer
            disabled={!!disabled}
            enableAnchor={getBooleanOption('enable_anchor')}
            enableQuery={getBooleanOption('enable_query')}
            enableRel={!!enableAttributes}
            enableTarget={enableAttributes ?? getDeprecatedOption('enable_target')}
            enableTitle={enableAttributes ?? getDeprecatedOption('enable_title')}
            excludedTypes={getSchemaOptionNames(schemaOptions, 'excluded_types') || []}
            locale={locale}
            onChange={onChange}
            onFinish={onFinish}
            types={getSchemaOptionNames(schemaOptions, 'types')}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
});
