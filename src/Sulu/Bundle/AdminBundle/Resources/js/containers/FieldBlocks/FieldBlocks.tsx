import equals from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import jexl from 'jexl';
import React, {Fragment} from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import BlockCollection from '../../components/BlockCollection';
import {translate} from '../../utils/Translator';
import {memoryFormStoreFactory, parentConditionDataProvider} from '../Form';
import FormOverlay from '../FormOverlay';
import snackbarStore from '../../stores/snackbarStore';
import conditionDataProviderRegistry from '../Form/registries/conditionDataProviderRegistry';
import {getDifference} from '../../utils/DifferenceCalculator';
import blockIdGenerator from '../../services/blockIdGenerator';
import blockPreviewTransformerRegistry from './registries/blockPreviewTransformerRegistry';
import FieldRenderer from './FieldRenderer';
import type {BlockError, ChangeContext, FieldTypeProps, FormStoreInterface, Schema, Tag, Type} from '../Form/types';
import type {BlockEntry} from './types';
import type {Message} from '../../components/BlockCollection/types';

const MISSING_BLOCK_ERROR_MESSAGE = 'The "block" field type needs at least one type to be configured!';
const BLOCK_PREVIEW_TAG = 'sulu.block_preview';
const SETTINGS_KEY = 'settings';
const SETTINGS_PREFIX = '/settings/';
const SETTINGS_TAG = 'sulu.block_setting_icon';

interface FieldBlocksSelf {
    openedBlockSettingsIndex: number | null | undefined,
    blockSettingsFormStore: FormStoreInterface | null | undefined,
    value: Array<BlockEntry> | null | undefined,
    oldIconValue: Array<BlockEntry> | null | undefined,
    computedIcons: Array<Array<string>>,
    readonly settingsFormKey: string | undefined,
    readonly addButtonText: string | undefined,
    readonly pasteButtonText: string | undefined,
    readonly collapsable: boolean | undefined,
    readonly movable: boolean | undefined,
    readonly generateBlockIds: boolean | undefined,
    readonly iconsMapping: Record<string, any>,
    readonly icons: Array<Array<string>>,
    getConditionData(data: {[key: string]: any}, dataPath?: string | null | undefined): {[key: string]: any},
    setValue: (value: Array<BlockEntry> | null | undefined) => void,
    handleBlockChange: (index: number, name: string, value: Record<string, any>, context?: ChangeContext) => void,
    handleBlocksChange: (value: Array<BlockEntry>) => void,
    handleSortEnd: () => void,
    getBlockSchemaType: (type?: string | null | undefined) => Type,
    renderBlockContent: (
        value: Record<string, any>,
        type: string,
        index: number,
        expanded: boolean
    ) => React.JSX.Element,
    renderExpandedBlockContent: (value: Record<string, any>, type: string, index: number) => React.JSX.Element,
    renderCollapsedBlockContent: (value: Record<string, any>, type: string, index: number) => React.JSX.Element,
    getBlockConditionData(block: Record<string, any>, index: number): Record<string, any>,
    handleSettingsClick: (index: number) => void,
    handleSettingsOverlayClose: () => void,
    handleSettingsOverlayConfirm: () => void,
    handleDisplaySnackbar: (message: Message) => void,
    closeSettingsOverlay: () => void,
    applySettingsFromOverlay: () => void,
    removeSections(blockSchemaTypeForm: Record<string, any>): Schema,
}

const FieldBlocks = extendable(function FieldBlocks(props: FieldTypeProps<Array<BlockEntry>>, self: FieldBlocksSelf) {
    const {defaultType, disabled, maxOccurs, minOccurs, types} = props;
    const value = self.value || [];
    const blockSettingsFormStore = self.blockSettingsFormStore;

    if (!defaultType) {
        throw new Error('The "block" field type needs a defaultType!');
    }

    if (!types) {
        throw new Error(MISSING_BLOCK_ERROR_MESSAGE);
    }

    const blockTypes = Object.keys(types).reduce<{[key: string]: string}>((blockTypes, current) => {
        blockTypes[current] = types[current].title;
        return blockTypes;
    }, {});

    return (
        <>
            <BlockCollection
                addButtonText={self.addButtonText}
                collapsable={self.collapsable}
                defaultType={defaultType}
                disabled={!!disabled}
                generateBlockIds={self.generateBlockIds ? blockIdGenerator.generateBlockIds : undefined}
                icons={self.icons}
                maxOccurs={maxOccurs}
                minOccurs={minOccurs}
                movable={self.movable}
                onChange={self.handleBlocksChange}
                onDisplaySnackbar={self.handleDisplaySnackbar}
                onSettingsClick={self.settingsFormKey ? self.handleSettingsClick : undefined}
                onSortEnd={self.handleSortEnd}
                pasteButtonText={self.pasteButtonText}
                renderBlockContent={self.renderBlockContent}
                types={blockTypes}
                value={value}
            />
            {self.openedBlockSettingsIndex !== undefined && blockSettingsFormStore && (
                <FormOverlay
                    confirmDisabled={!blockSettingsFormStore.dirty}
                    confirmText={translate('sulu_admin.apply')}
                    formStore={blockSettingsFormStore}
                    onClose={self.handleSettingsOverlayClose}
                    onConfirm={self.handleSettingsOverlayConfirm}
                    open={!!blockSettingsFormStore}
                    size="small"
                    title={translate('sulu_admin.block_settings')}
                />
            )}
        </>
    );
}, {
    setup(self) {
        self.computedIcons = [];

        self.setValue = action((value: Array<BlockEntry> | null | undefined) => {
            self.value = value;
        });

        self.handleBlockChange = (index: number, name: string, value: Record<string, any>, context?: ChangeContext) => {
            const {onChange} = self.props;
            const oldValues = self.value;

            if (!oldValues) {
                return;
            }

            const newValues = toJS(oldValues);
            jsonpointer.set(newValues[index], '/' + name, value);

            self.setValue(newValues);

            onChange(newValues, context);
        };

        self.handleBlocksChange = (value: Array<BlockEntry>) => {
            const {onChange} = self.props;

            self.setValue(value);
            onChange(value);
        };

        self.handleSortEnd = () => {
            const {onFinish} = self.props;
            onFinish();
        };

        self.getBlockSchemaType = (type?: string | null | undefined) => {
            const {defaultType, schemaPath, types} = self.props;

            if (!type) {
                throw new Error(
                    'It is impossible that a block has no type. This should not happen and is likely a bug.'
                );
            }

            if (!types) {
                throw new Error(MISSING_BLOCK_ERROR_MESSAGE);
            }

            if (types[type]) {
                return types[type];
            }

            if (!defaultType) {
                throw new Error(
                    'It is impossible that a block has no defaultType. This should not happen and is likely a bug.'
                );
            }

            if (!types[defaultType]) {
                throw new Error(
                    'The default type should exist in block "' + schemaPath + '".'
                );
            }

            return types[defaultType];
        };

        self.renderBlockContent = (value: Record<string, any>, type: string, index: number, expanded: boolean) => {
            return expanded
                ? self.renderExpandedBlockContent(value, type, index)
                : self.renderCollapsedBlockContent(value, type, index);
        };

        self.renderExpandedBlockContent = (value: Record<string, any>, type: string, index: number) => {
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

            const blockSchemaType = self.getBlockSchemaType(type);
            const errors = toJS(error) as BlockError | null | undefined;

            return (
                <FieldRenderer
                    data={data}
                    dataPath={dataPath + '/' + index}
                    errors={errors && errors.length > index && errors[index] ? errors[index] : undefined}
                    formInspector={formInspector}
                    index={index}
                    onChange={self.handleBlockChange}
                    onFieldFinish={onFinish}
                    onSuccess={onSuccess}
                    router={router}
                    schema={blockSchemaType.form}
                    schemaPath={schemaPath + '/types/' + type + '/form'}
                    showAllErrors={showAllErrors}
                    value={value}
                />
            );
        };

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        self.renderCollapsedBlockContent = (value: Record<string, any>, type: string, index: number) => {
            const blockSchemaType = self.getBlockSchemaType(type);
            const blockSchemaTypeForm = self.removeSections(blockSchemaType.form);

            const previewPropertyNames = Object.keys(blockSchemaTypeForm)
                .filter((schemaKey) => {
                    const schemaEntryTags = blockSchemaTypeForm[schemaKey].tags;
                    return schemaEntryTags &&
                        value[schemaKey] &&
                        schemaEntryTags.some((tag) => tag.name === BLOCK_PREVIEW_TAG);
                })
                .sort((propertyName1, propertyName2) => {
                    const propertyTags1 = blockSchemaTypeForm[propertyName1].tags;
                    const propertyTags2 = blockSchemaTypeForm[propertyName2].tags;

                    if (!propertyTags1 || !propertyTags2) {
                        throw new Error(
                            'All properties without any tag should have been filtered before.'
                            + ' This should not happen and is likely a bug.'
                        );
                    }

                    const propertyTag1 = propertyTags1.find((tag) => tag.name === BLOCK_PREVIEW_TAG);
                    const propertyTag2 = propertyTags2.find((tag) => tag.name === BLOCK_PREVIEW_TAG);

                    if (!propertyTag1 || !propertyTag2) {
                        throw new Error(
                            'All properties not having the "sulu.block_preview" tag should have been filtered before.'
                            + ' This should not happen and is likely a bug.'
                        );
                    }

                    return (propertyTag2.priority || 0) - (propertyTag1.priority || 0);
                });

            if (previewPropertyNames.length === 0) {
                for (const fieldTypeKey of blockPreviewTransformerRegistry.blockPreviewTransformerKeysByPriority) {
                    for (const propertyName of Object.keys(blockSchemaTypeForm)) {
                        if (blockSchemaTypeForm[propertyName].type === fieldTypeKey && value[propertyName]) {
                            previewPropertyNames.push(propertyName);
                            break;
                        }
                    }

                    if (previewPropertyNames.length >= 3) {
                        break;
                    }
                }
            }

            return (
                <Fragment>
                    {previewPropertyNames.map((previewPropertyName) =>
                        blockPreviewTransformerRegistry.has(blockSchemaTypeForm[previewPropertyName].type)
                        && value[previewPropertyName]
                        && (
                            <Fragment key={previewPropertyName}>
                                {blockPreviewTransformerRegistry
                                    .get(blockSchemaTypeForm[previewPropertyName].type)
                                    .transform(value[previewPropertyName], blockSchemaTypeForm[previewPropertyName])
                                }
                            </Fragment>
                        )
                    )}
                </Fragment>
            );
        };

        self.handleSettingsClick = action((index: number) => {
            const settingsFormKey = self.settingsFormKey;

            if (!settingsFormKey || !self.value) {
                return;
            }

            // create new formstore to make sure that overlay displays correct data
            self.blockSettingsFormStore?.destroy();
            // the settings are left out, because the copy would not follow changes made in the overlay
            const {[SETTINGS_KEY]: settings, ...block} = self.value[index];
            self.blockSettingsFormStore = memoryFormStoreFactory.createFromFormKey(
                settingsFormKey,
                {...self.value[index][SETTINGS_KEY]},
                self.props.formInspector.locale,
                undefined,
                self.props.formInspector.options,
                {__block: self.getBlockConditionData(block, index)}
            );

            self.openedBlockSettingsIndex = index;
        });

        self.handleSettingsOverlayClose = () => {
            self.closeSettingsOverlay();
        };

        self.handleSettingsOverlayConfirm = () => {
            self.applySettingsFromOverlay();
            self.closeSettingsOverlay();
        };

        self.handleDisplaySnackbar = (message: Message) => {
            snackbarStore.add(message, 2500);
        };

        self.closeSettingsOverlay = action(() => {
            self.openedBlockSettingsIndex = undefined;
        });

        self.applySettingsFromOverlay = () => {
            const {onChange} = self.props;
            const oldValues = self.value || [];

            const {blockSettingsFormStore, openedBlockSettingsIndex} = self;

            if (!blockSettingsFormStore
                || openedBlockSettingsIndex === undefined
                || openedBlockSettingsIndex === null
                || !oldValues)
            {
                return;
            }

            const newValue = [
                ...oldValues.slice(0, openedBlockSettingsIndex),
                {...oldValues[openedBlockSettingsIndex], [SETTINGS_KEY]: blockSettingsFormStore.data},
                ...oldValues.slice(openedBlockSettingsIndex + 1),
            ];

            self.setValue(newValue);
            onChange(newValue);
        };

        self.setValue(self.props.value);
    },
    methods: {
        openedBlockSettingsIndex: undefined,

        blockSettingsFormStore: undefined as FormStoreInterface | null | undefined,

        value: undefined as Array<BlockEntry> | null | undefined,

        componentDidMount() {
            if (this.settingsFormKey) {
                // initialize empty blockSettingsFormStore because schema of the store is used for determining
                // iconsMapping
                this.blockSettingsFormStore = memoryFormStoreFactory.createFromFormKey(
                    this.settingsFormKey,
                    {},
                    this.props.formInspector.locale,
                    undefined,
                    this.props.formInspector.options
                );
            }
        },

        componentDidUpdate(prevProps: FieldTypeProps<Array<BlockEntry>>) {
            const {defaultType, onChange, types, value} = this.props;

            const {types: oldTypes} = prevProps;

            if (!equals(toJS(prevProps.value), toJS(value))){
                // Only sync from this.props if no local changes were made since the last render.
                // This prevents stale echoed values from overwriting local changes
                // (e.g., default values applied by field components during mount).
                if (!this.value || equals(toJS(this.value), toJS(prevProps.value))) {
                    this.setValue(value);
                }
            }

            if (!types || !oldTypes) {
                throw new Error(MISSING_BLOCK_ERROR_MESSAGE);
            }

            let newValue = toJS(value);

            if (newValue && types !== oldTypes) {
                if (!defaultType) {
                    throw new Error(
                        'It is impossible that a block has no defaultType. This should not happen and is likely a bug.'
                    );
                }

                // set block to default type if type does not longer exist
                // this could happen for example in a template switch
                newValue = newValue.map((block) => {
                    if (!types[block.type]) {
                        return {...block, type: defaultType};
                    }

                    return block;
                });
            }

            // onChange should only be called when value was changed else it will end in a infinite loop
            if (newValue && !equals(toJS(value), newValue)) {
                onChange(newValue);
            }
        },

        componentWillUnmount() {
            this.blockSettingsFormStore?.destroy();
        },

        get settingsFormKey(): string | undefined {
            const {
                schemaOptions: {
                    settings_form_key: {
                        value: settingsFormKey,
                    } = {},
                },
            } = this.props;

            if (settingsFormKey !== undefined && typeof settingsFormKey !== 'string') {
                throw new Error('The "block" field types only accepts strings as "settings_form_key" schema option!');
            }

            return settingsFormKey;
        },

        get addButtonText(): string | undefined {
            const {
                schemaOptions: {
                    add_button_text: {
                        title: addButtonText,
                    } = {},
                },
            } = this.props;

            if (addButtonText !== undefined && typeof addButtonText !== 'string') {
                throw new Error('The "block" field types only accepts strings as "add_button_text" schema option!');
            }

            return addButtonText;
        },

        get pasteButtonText(): string | undefined {
            const {
                schemaOptions: {
                    paste_button_text: {
                        title: pasteButtonText,
                    } = {},
                },
            } = this.props;

            if (pasteButtonText !== undefined && typeof pasteButtonText !== 'string') {
                throw new Error('The "block" field types only accepts strings as "paste_button_text" schema option!');
            }

            return pasteButtonText;
        },

        get collapsable(): boolean | undefined {
            const {
                schemaOptions: {
                    collapsable: {
                        value: collapsable,
                    } = {},
                },
            } = this.props;

            if (collapsable !== undefined && typeof collapsable !== 'boolean') {
                throw new Error('The "block" field types only accepts booleans as "collapsable" schema option!');
            }

            return collapsable;
        },

        get movable(): boolean | undefined {
            const {
                schemaOptions: {
                    movable: {
                        value: movable,
                    } = {},
                },
            } = this.props;

            if (movable !== undefined && typeof movable !== 'boolean') {
                throw new Error('The "block" field types only accepts booleans as "collapsable" schema option!');
            }

            return movable;
        },

        get generateBlockIds(): boolean | undefined {
            const {
                schemaOptions: {
                    block_id_generator: {
                        value: blockIdGenerator,
                    } = {},
                },
            } = this.props;

            if (blockIdGenerator !== undefined && typeof blockIdGenerator !== 'boolean') {
                throw new Error('The "block" field types only accepts booleans as "block_id_generator" schema option!');
            }

            return blockIdGenerator;
        },

        get iconsMapping(): Record<string, any> {
            const settingsSchema = this.blockSettingsFormStore?.schema;

            if (!settingsSchema) {
                return {};
            }

            const iconMappingReducerCreator = (prefixSchemaKey: string = '') => (
                iconsMapping: Record<string, any>,
                schemaKey: string
            ): Record<string, any> => {
                const pointer = '/' + prefixSchemaKey + schemaKey;

                if (!jsonpointer.has(settingsSchema, pointer)) {
                    return iconsMapping;
                }

                const schemaEntry = jsonpointer.get(settingsSchema, pointer);

                if (schemaEntry.items) {
                    return Object.keys(schemaEntry.items).reduce(
                        iconMappingReducerCreator(schemaKey + '/items/'),
                        iconsMapping
                    );
                }

                const blockSettingsTag = schemaEntry.tags.find((tag: Tag) => tag.name === SETTINGS_TAG);

                if (blockSettingsTag) {
                    iconsMapping[SETTINGS_PREFIX + schemaKey] = blockSettingsTag.attributes;
                }

                return iconsMapping;
            };

            return Object.keys(settingsSchema).reduce(iconMappingReducerCreator(), {});
        },

        get icons(): Array<Array<string>> {
            if (!this.value || Object.keys(this.iconsMapping).length === 0) {
                return [];
            }

            const jsValue = toJS(this.value);
            const changedValues = getDifference(jsValue, this.oldIconValue);
            this.oldIconValue = jsValue;

            for (const key in changedValues) {
                const value = this.value[key];

                const icons: Array<string> = [];

                for (const pointer in this.iconsMapping) {
                    const visibleCondition = this.iconsMapping[pointer].visibleCondition;
                    const icon = this.iconsMapping[pointer].icon;

                    if (
                        ( // evaluate visible condition
                            visibleCondition !== undefined &&
                            jexl.evalSync(visibleCondition, this.getConditionData(value, pointer))
                        )
                        ||
                        ( // use value from pointer if no visible condition is defined
                            visibleCondition === undefined &&
                            jsonpointer.has(value, pointer) &&
                            jsonpointer.get(value, pointer)
                        )
                    ) {
                        icons.push(icon);
                    }
                }

                this.computedIcons[parseInt(key)] = icons;
            }

            if (this.computedIcons.length !== this.value.length) {
                this.computedIcons = this.computedIcons.slice(0, this.value.length);
            }

            return this.computedIcons;
        },

        getConditionData(data: {[key: string]: any}, dataPath?: string | null | undefined) {
            const {formInspector} = this.props;

            return conditionDataProviderRegistry.getAll().reduce(
                function(data, conditionDataProvider) {
                    return {...data, ...conditionDataProvider(data, dataPath, formInspector)};
                },
                {...data}
            );
        },

        getBlockConditionData(block: Record<string, any>, index: number) {
            const {data, dataPath, formInspector} = this.props;
            const blockConditionData = {...block, ...parentConditionDataProvider(data, dataPath + '/' + index)};

            // a block inside a settings form continues with the block owning that form as its outermost parent
            const owningBlock = formInspector.options?.__block;
            if (owningBlock !== undefined) {
                let outermost = blockConditionData;
                while (outermost.__parent) {
                    outermost = outermost.__parent;
                }
                outermost.__parent = owningBlock;
            }

            return blockConditionData;
        },

        removeSections(blockSchemaTypeForm: Record<string, any>) {
            let filteredForm: Schema = {};
            Object.keys(blockSchemaTypeForm).forEach((key) => {
                if (blockSchemaTypeForm[key]['type'] === 'section') {
                    filteredForm = {...filteredForm, ...this.removeSections(blockSchemaTypeForm[key]['items'])};
                    return false;
                }

                filteredForm[key] = blockSchemaTypeForm[key];
            });

            return filteredForm;
        },
    },
});

decorate(FieldBlocks, {
    openedBlockSettingsIndex: observable,
    blockSettingsFormStore: observable,
    value: observable,
    componentDidMount: action,
    settingsFormKey: computed,
    addButtonText: computed,
    pasteButtonText: computed,
    collapsable: computed,
    movable: computed,
    generateBlockIds: computed,
    iconsMapping: computed,
    icons: computed,
});

export default FieldBlocks;
