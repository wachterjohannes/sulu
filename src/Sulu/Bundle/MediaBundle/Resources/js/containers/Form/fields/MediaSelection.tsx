import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import log from 'loglevel';
import userStore from 'sulu-admin-bundle/stores/userStore';
import {computed, decorate, isArrayLike, observable} from 'mobx';
import {
    convertClassificationsFromParams,
    convertDisplayOptionsFromParams,
    convertFormatsFromParams,
    convertMediaTypesFromParams,
    validateDisplayOption,
} from '../../../utils/MediaSelectionHelper';
import MultiMediaSelection from '../../MultiMediaSelection';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Media} from '../../../types';
import type {Value} from '../../MultiMediaSelection';

interface MediaSelectionSelf {
    readonly value: Value | null | undefined,
    handleChange: (value: Value) => void,
    handleItemClick: (itemId: string | number, item?: Media | null | undefined) => void,
}

const MediaSelection = extendable(function MediaSelection(props: FieldTypeProps<Value>, self: MediaSelectionSelf) {
    const {disabled, formInspector, schemaOptions} = props;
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
        sortable: {
            value: sortable = true,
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

    if (sortable !== undefined && typeof sortable !== 'boolean') {
        throw new Error('The "sortable" schema option must be a boolean if given!');
    }

    return (
        <MultiMediaSelection
            classifications={classificationValues}
            disabled={!!disabled}
            displayOptions={displayOptionValues}
            formats={formatValues}
            locale={locale}
            onChange={self.handleChange}
            onItemClick={self.handleItemClick}
            sortable={sortable}
            types={mediaTypeValues}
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

        self.handleItemClick = (itemId: string | number, item?: Media | null | undefined) => {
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
            onChange({ids: [], displayOption: defaultDisplayOption}, {isDefaultValue: true});
        }
    },
    methods: {
        get value(): Value | null | undefined {
            const {value, dataPath} = this.props;

            if (value && isArrayLike(value)) {
                log.warn(
                    'The "MediaSelection" field with the path "' + dataPath + '" expects an object with an "ids" '
                    + 'property as value but received an array instead. Is it possible that your API returns an array '
                    + 'of ids or an array serialized objects?'
                    + '\n\nThe Sulu form view expects that your API returns the data in the same format as it is sent '
                    + 'to the server when submitting the form. '
                    + '\nSulu will try to extract the required data from the given array heuristically. '
                    + 'This decreases performance and might lead to errors or other unexpected behaviour.'
                );

                // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
                return {ids: value.map((item) => item && typeof item === 'object' ? item.id : item)};
            }

            if (value && (typeof value !== 'object' || !isArrayLike(value.ids))) {
                throw new Error(
                    'The "MediaSelection" field expects an object with an "ids" property and '
                    + 'an optional "displayOption" property as value.'
                );
            }

            return value;
        },
    },
});

decorate(MediaSelection, {
    value: computed,
});

export default MediaSelection;
