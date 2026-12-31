import React from 'react';
import {action, decorate, observable, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import equals from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import {userStore} from 'sulu-admin-bundle/stores';
import {createBlockIdBackfiller, readBlockIdGeneratorOption} from 'sulu-admin-bundle/services';
import ImageMapContainer from '../../../ImageMap';
import FieldRenderer from './FieldRenderer';
import type {ReactNode} from 'react';
import type {Type} from 'sulu-admin-bundle/containers/Form/types';
import type {BlockIdBackfiller} from 'sulu-admin-bundle/services/blockIdGenerator';
import type {FieldTypeProps, BlockError} from 'sulu-admin-bundle/types';
import type {Value} from '../../../ImageMap/types';

const MISSING_TYPE_ERROR_MESSAGE = 'The "image_map" field type needs at least one type to be configured!';

interface ImageMapSelf {
    value: Value | null | undefined,
    backfillBlockIds: BlockIdBackfiller,
    readonly generateBlockIds: boolean | undefined,
    generateMissingBlockIds: () => void,
    setValue: (value?: Value | null) => void,
    handleChange: (value: Value) => void,
    getHotspotFormSchemaType: (type?: string | null | undefined) => Type,
    handleHotspotFormChange: (index: number, name: string, value: Record<string, any>) => void,
    renderHotspotForm: (value: Record<string, any>, type: string, index: number) => ReactNode,
}

const ImageMap = extendable(function ImageMap(props: FieldTypeProps<Value>, self: ImageMapSelf) {
    const {
        defaultType,
        disabled,
        error,
        formInspector,
        onFinish,
        types,
    } = props;

    const locale = formInspector.locale
        ? formInspector.locale
        : observable.box(userStore.contentLocale);

    if (!defaultType) {
        throw new Error('The "image_map" field type needs a defaultType!');
    }

    if (!types) {
        throw new Error(MISSING_TYPE_ERROR_MESSAGE);
    }

    const formTypes = Object.keys(types).reduce((formTypes, current) => {
        formTypes[current] = types[current].title;
        return formTypes;
    }, {});

    return (
        <ImageMapContainer
            defaultFormType={defaultType}
            disabled={!!disabled}
            locale={locale}
            onChange={self.handleChange}
            onFinish={onFinish}
            renderHotspotForm={self.renderHotspotForm}
            types={formTypes}
            valid={!error}
            value={self.value || undefined}
        />
    );
}, {
    setup(self) {
        // Shared with FieldBlocks: fills missing hotspot ids without dirtying the form.
        self.backfillBlockIds = createBlockIdBackfiller((value) => {
            self.setValue(value);
            self.props.onChange(value, {isDefaultValue: true});
        });

        self.generateMissingBlockIds = () => {
            if (!self.generateBlockIds) {
                return;
            }

            // Getter so the backfiller merges the ids into the current value, not a stale snapshot.
            self.backfillBlockIds(() => self.value, self.props.types);
        };

        self.setValue = action((value?: Value | null) => {
            self.value = value;
        });

        self.handleChange = (value: Value) => {
            const {onChange} = self.props;

            self.setValue(value);

            onChange(value);
        };

        self.getHotspotFormSchemaType = (type?: string | null | undefined) => {
            const {defaultType, schemaPath, types} = self.props;

            if (!type) {
                throw new Error(
                    'It is impossible that a hotspot has no formType. This should not happen and is likely a bug.'
                );
            }

            if (!types) {
                throw new Error(MISSING_TYPE_ERROR_MESSAGE);
            }

            if (types[type]) {
                return types[type];
            }

            if (!defaultType) {
                throw new Error(
                    'It is impossible that a image_map has no defaultType. This should not happen and is likely a bug.'
                );
            }

            if (!types[defaultType]) {
                throw new Error(
                    'The default type should exist in image_map "' + schemaPath + '". ' +
                    'This should not happen and is likely a bug.'
                );
            }

            return types[defaultType];
        };

        self.handleHotspotFormChange = (index: number, name: string, value: Record<string, any>) => {
            const {onChange} = self.props;
            const oldValues = self.value;

            if (!oldValues) {
                throw new Error(
                    'It is impossible that this ImageMap has no value. This should not happen and is likely a bug.'
                );
            }

            const newValues = toJS(oldValues);
            jsonpointer.set(newValues.hotspots[index], '/' + name, value);

            self.setValue(newValues);

            onChange(newValues);
        };

        self.renderHotspotForm = (value: Record<string, any>, type: string, index: number) => {
            const {
                data,
                dataPath,
                error,
                formInspector,
                onFinish,
                onSuccess,
                router,
                schemaPath,
                showAllErrors,
            } = self.props;

            const hotspotFormSchemaType = self.getHotspotFormSchemaType(type);
            const errors = ((toJS(error) as any) as BlockError | null | undefined);

            return (
                <FieldRenderer
                    data={data}
                    dataPath={dataPath + '/hotspots/' + index}
                    errors={errors && errors.length > index && errors[index] ? errors[index] : undefined}
                    formInspector={formInspector}
                    index={index}
                    onChange={self.handleHotspotFormChange}
                    onFieldFinish={onFinish}
                    onSuccess={onSuccess}
                    router={router}
                    schema={hotspotFormSchemaType.form}
                    schemaPath={schemaPath + '/types/' + type + '/form'}
                    showAllErrors={showAllErrors}
                    value={value}
                />
            );
        };

        self.setValue(self.props.value);
    },
    methods: {
        componentDidMount() {
            this.generateMissingBlockIds();
        },

        componentDidUpdate(prevProps: FieldTypeProps<Value>) {
            const {value} = this.props;

            if (!equals(prevProps.value, value)) {
                this.setValue(value);

                this.generateMissingBlockIds();
            }
        },

        get generateBlockIds(): boolean | undefined {
            return readBlockIdGeneratorOption(this.props.schemaOptions, 'image_map');
        },
    },
});

decorate(ImageMap, {
    value: observable,
});

export default ImageMap;
