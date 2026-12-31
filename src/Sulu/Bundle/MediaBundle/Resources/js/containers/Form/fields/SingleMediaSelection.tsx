import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import userStore from 'sulu-admin-bundle/stores/userStore';
import {computed, decorate, isArrayLike, observable} from 'mobx';
import {
    convertClassificationsFromParams,
    convertDisplayOptionsFromParams,
    convertFormatsFromParams,
    convertMediaTypesFromParams,
    validateDisplayOption,
} from '../../../utils/MediaSelectionHelper';
import SingleMediaSelectionComponent from '../../SingleMediaSelection';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Media} from '../../../types';
import type {Value} from '../../SingleMediaSelection';

interface SingleMediaSelectionSelf {
    readonly value: Value | null | undefined,
    handleChange: (value: Value) => void,
    handleItemClick: (itemId?: number | null | undefined, item?: Media | null | undefined) => void,
}

const SingleMediaSelection = extendable(function SingleMediaSelection(
    props: FieldTypeProps<Value>,
    self: SingleMediaSelectionSelf
) {
    const {disabled, error, formInspector, schemaOptions} = props;
    const {
        displayOptions: {
            value: displayOptions,
        } = {},
        formats: {
            value: formats,
        } = {},
        classifications: {
            value: classifications,
        } = {},
        types: {
            value: mediaTypes,
        } = {},
    } = schemaOptions;
    const locale = formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);

    if (displayOptions !== undefined && displayOptions !== null && !isArrayLike(displayOptions)) {
        throw new Error('The "displayOptions" option has to be an Array if set.');
    }

    // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
    const displayOptionValues = convertDisplayOptionsFromParams(displayOptions);

    if (formats !== undefined && formats !== null && !isArrayLike(formats)) {
        throw new Error('The "formats" option has to be an Array if set.');
    }

    // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
    const formatValues = convertFormatsFromParams(formats);

    if (mediaTypes !== undefined && mediaTypes !== null && typeof mediaTypes !== 'string') {
        throw new Error('The "types" option has to be a string if set.');
    }

    const mediaTypeValues = convertMediaTypesFromParams(mediaTypes);

    if (classifications !== undefined && classifications !== null && typeof classifications !== 'string') {
        throw new Error('The "classifications" option has to be a string if set.');
    }

    const classificationValues = convertClassificationsFromParams(classifications);

    return (
        <SingleMediaSelectionComponent
            classifications={classificationValues}
            disabled={!!disabled}
            displayOptions={displayOptionValues}
            formats={formatValues}
            locale={locale}
            onChange={self.handleChange}
            onItemClick={self.handleItemClick}
            types={mediaTypeValues}
            valid={!error}
            value={self.value ? self.value : undefined}
        />
    );
}, {
    setup(self) {
        self.handleChange = (value: Value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };

        self.handleItemClick = (itemId?: number | null | undefined, item?: Media | null | undefined) => {
            const {router} = self.props;

            if (!router || !item) {
                return;
            }

            const {id, locale} = item;

            router.navigate('sulu_media.form', {id, locale});
        };

        const {onChange, schemaOptions} = self.props;

        const {
            defaultDisplayOption: {
                value: defaultDisplayOption,
            } = {},
        } = schemaOptions;

        if (!defaultDisplayOption) {
            return;
        }

        if (typeof defaultDisplayOption !== 'string' || !validateDisplayOption(defaultDisplayOption)) {
            throw new Error(
                'The children of "defaultDisplayOption" contains the invalid value "'
                + (defaultDisplayOption.toString() + '') + '".'
            );
        }

        if (self.value === undefined) {
            onChange({id: undefined, displayOption: defaultDisplayOption}, {isDefaultValue: true});
        }
    },
    methods: {
        get value(): Value | null | undefined {
            const {value, dataPath} = this.props;

            if (value && typeof value !== 'object') {
                throw new Error(
                    'The "SingleMediaSelection" field with the path "' + dataPath + '" expects an object with an "id" '
                    + 'property and an optional "displayOption" property as value. Is it possible that your API '
                    + 'returns something else?'
                    + '\n\nThe Sulu form view expects that your API returns the data in the same format as it is sent '
                    + 'to the server when submitting the form.'
                );
            }

            return value;
        },
    },
});

decorate(SingleMediaSelection, {
    value: computed,
});

export default SingleMediaSelection;
