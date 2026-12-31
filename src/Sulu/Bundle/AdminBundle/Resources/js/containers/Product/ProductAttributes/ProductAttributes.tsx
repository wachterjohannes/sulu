import React from 'react';
import {action, computed, decorate, observable, reaction, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import {extendable} from '../../../compat/extendable';
import {translate} from '../../../utils/Translator';
import Input from '../../../components/Input';
import Loader from '../../../components/Loader';
import Toggler from '../../../components/Toggler';
import Router from '../../../services/Router';
import FormInspector from '../../Form/FormInspector';
import memoryFormStoreFactory from '../../Form/stores/memoryFormStoreFactory';
import ProductAttributesRenderer from './ProductAttributesRenderer';
import productAttributesRendererStyles from './productAttributesRenderer.scss';
import type {ReactNode} from 'react';
import type {Row} from './ProductAttributesRenderer';
import type {Error as FieldError, ErrorCollection, FormStoreInterface} from '../../Form/types';

const FORM_KEY = 'product_attributes';

// Field names in the product_attributes form are "attribute_<id>", mirrored by the bundle's AttributeFieldFactory.
const NAME_PREFIX = 'attribute_';

function isEmpty(value: unknown): boolean {
    if (value === undefined || value === null || value === '') {
        return true;
    }

    if (Array.isArray(value)) {
        return value.length === 0;
    }

    if (typeof value === 'object') {
        // an attribute with several properties is empty when none of its properties has a value
        return Object.values(value).every(isEmpty);
    }

    return false;
}

type Props = {
    dataPath: string,
    disabled: boolean,
    error?: FieldError | ErrorCollection | null | undefined,
    formInspector: FormInspector,
    onChange: (value: Record<string, unknown>) => void,
    onFinish: (dataPath: string, schemaPath: string) => void,
    router: Router | null | undefined,
    schemaPath: string,
    showAllErrors: boolean,
    value: Record<string, unknown> | null | undefined,
    variant: boolean,
};

type Selector = {productFamily: string, productType?: string} | {product: string};

interface ProductAttributesSelf {
    createFormStore: (selector: Selector | undefined) => void,
    readonly data: Record<string, unknown>,
    readonly errors: Record<string, FieldError | ErrorCollection>,
    filter: string,
    filterItem: (row: Row) => boolean,
    readonly formInspector: FormInspector | undefined,
    formStore: FormStoreInterface | undefined,
    handleChange: (name: string, fieldValue?: unknown) => void,
    handleFilterChange: (filter: string | null | undefined) => void,
    handleFilterClear: () => void,
    handleFinish: (rowDataPath: string) => void,
    handleHideEmptyChange: (checked: boolean) => void,
    hideEmpty: boolean,
    renderToolbar(): ReactNode,
    readonly selector: Selector | undefined,
    selectorDisposer: () => void,
    syncValue(): void,
}

/**
 * Edits a product's attribute values in its own form store, built from the product_attributes form
 * of the selected family (or the parent's family for a new variant). The host form validates the
 * values through its JSON schema, the errors come back through the field's error prop.
 *
 * The store keys its data by field name (attribute_<id>), the host value by attribute id.
 *
 * @experimental We can not yet give BC Promise for this new container in Sulu 3.1.
 */
const ProductAttributes = extendable(function ProductAttributes(props: Props, self: ProductAttributesSelf) {
    const {disabled, router} = props;
    const {formInspector, formStore} = self;

    // The store is built in componentDidMount, so the first render has none yet.
    if (!formStore || !formInspector || formStore.loading) {
        return <Loader />;
    }

    return (
        <ProductAttributesRenderer
            allExpanded={self.filter.trim() !== ''}
            data={formStore.data}
            disabled={disabled}
            errors={self.errors}
            filterItem={self.filterItem}
            formInspector={formInspector}
            onChange={self.handleChange}
            onFinish={self.handleFinish}
            router={router}
            schema={formStore.schema}
            toolbar={self.renderToolbar()}
        />
    );
}, {
    setup(self) {
        self.formStore = undefined;
        self.hideEmpty = false;
        self.filter = '';

        self.createFormStore = action((selector: Selector | undefined) => {
            if (self.formStore) {
                self.formStore.destroy();
            }

            const {formInspector, variant} = self.props;
            // The variant form has no type field, so it names the type itself.
            const metadataOptions = variant ? {...selector, productType: 'variant'} : {...selector};

            self.formStore = memoryFormStoreFactory.createFromFormKey(
                FORM_KEY,
                self.data,
                formInspector.locale,
                undefined,
                metadataOptions
            );
        });

        self.handleChange = (name: string, fieldValue?: unknown) => {
            const {formStore} = self;
            if (!formStore) {
                throw new Error('A row changed without a form store. This should not happen and is likely a bug.');
            }

            formStore.change('/' + name, fieldValue);
            self.props.onChange({...self.props.value, [name.substring(NAME_PREFIX.length)]: fieldValue});
        };

        // The row finishes on the host form under its host path, so the host validates and marks it modified.
        self.handleFinish = (rowDataPath: string) => {
            const {dataPath, onFinish, schemaPath} = self.props;
            const id = rowDataPath.substring(1 + NAME_PREFIX.length);

            onFinish(dataPath + '/' + id, schemaPath);
        };

        // The renderer asks per row, so the toolbar's filter and its hide-empty toggle are answered in one place.
        self.filterItem = (row: Row): boolean => {
            const {formStore} = self;
            const needle = self.filter.trim().toLowerCase();

            if (needle && !(row.schema.label || '').toLowerCase().includes(needle)) {
                return false;
            }

            if (self.hideEmpty && (!formStore || isEmpty(toJS(formStore.data[row.name])))) {
                return false;
            }

            return true;
        };

        self.handleHideEmptyChange = action((checked: boolean) => {
            self.hideEmpty = checked;
        });

        self.handleFilterChange = action((filter: string | null | undefined) => {
            self.filter = filter || '';
        });

        self.handleFilterClear = action(() => {
            self.filter = '';
        });
    },
    methods: {
        componentDidMount() {
            // The family is read from the host store, not from a prop, so only a reaction sees it change.
            this.selectorDisposer = reaction(() => this.selector, this.createFormStore, {fireImmediately: true});
        },

        componentDidUpdate(prevProps: Props) {
            if (!equals(toJS(prevProps.value), toJS(this.props.value))) {
                this.syncValue();
            }
        },

        componentWillUnmount() {
            this.selectorDisposer();

            if (this.formStore) {
                this.formStore.destroy();
            }
        },

        get formInspector(): FormInspector | undefined {
            const {formStore} = this;
            const {formInspector: {locales}} = this.props;

            return formStore ? new FormInspector(formStore, locales) : undefined;
        },

        get selector(): Selector | undefined {
            const {formInspector, variant} = this.props;

            const productFamily = formInspector.getValueByPath('/productFamily');
            if (typeof productFamily === 'string' && productFamily) {
                const productType = formInspector.getValueByPath('/type');

                return !variant && typeof productType === 'string' && productType
                    ? {productFamily, productType}
                    : {productFamily};
            }

            const product = formInspector.options ? formInspector.options.parentId : undefined;
            if (typeof product === 'string' && product) {
                return {product};
            }

            return undefined;
        },

        get data(): Record<string, unknown> {
            const value = this.props.value || {};
            const data: Record<string, unknown> = {};

            Object.keys(value).forEach((id) => {
                data[NAME_PREFIX + id] = value[id];
            });

            return data;
        },

        // Mirrors a host value replaced from outside, e.g. a save response or "delete draft".
        // Written as a server value so the inner store does not go dirty from a change the user did not make.
        syncValue() {
            const {formStore} = this;
            if (!formStore) {
                return;
            }

            const {data} = this;
            const changes: Record<string, unknown> = {};
            new Set([...Object.keys(data), ...Object.keys(formStore.data)]).forEach((name) => {
                if (formStore.data[name] !== data[name]) {
                    changes['/' + name] = data[name];
                }
            });

            if (Object.keys(changes).length > 0) {
                formStore.changeMultiple(changes, {isServerValue: true});
            }
        },

        /*
         * The host errors sit at /attributes/<id>; a row shows its error once touched or when the form asks for all.
         * An attribute with several properties has errors keyed by property, each shown once that property was touched.
         * The numeric ids make the host store build an observable array, read as a plain one like FieldBlocks does.
         */
        get errors(): Record<string, FieldError | ErrorCollection> {
            const {dataPath, error, formInspector, showAllErrors} = this.props;
            const errors: Record<string, FieldError | ErrorCollection> = {};

            if (!error || typeof error !== 'object' || 'keyword' in error && typeof error.keyword === 'string') {
                return errors;
            }

            // an object or an array, both read by their set keys
            const rowErrors = toJS(error) as Record<string, ErrorCollection | null | undefined>;
            Object.keys(rowErrors).forEach((id) => {
                const rowError = rowErrors[id];
                if (!rowError) {
                    return;
                }

                if (showAllErrors || formInspector.isFieldModified(dataPath + '/' + id)) {
                    errors[NAME_PREFIX + id] = rowError;

                    return;
                }

                if (typeof rowError.keyword !== 'string') {
                    const itemErrors: ErrorCollection = {};
                    Object.keys(rowError)
                        .filter((item) => formInspector.isFieldModified(dataPath + '/' + id + '/' + item))
                        .forEach((item) => {
                            itemErrors[item] = rowError[item];
                        });

                    if (Object.keys(itemErrors).length > 0) {
                        errors[NAME_PREFIX + id] = itemErrors;
                    }
                }
            });

            return errors;
        },

        renderToolbar() {
            return (
                <div className={productAttributesRendererStyles.toolbar}>
                    <div className={productAttributesRendererStyles.search}>
                        <Input
                            icon="su-search"
                            onChange={this.handleFilterChange}
                            onClearClick={this.handleFilterClear}
                            placeholder={translate('sulu_admin.filter_attributes')}
                            value={this.filter}
                        />
                    </div>
                    <div className={productAttributesRendererStyles.hideEmpty}>
                        <Toggler checked={this.hideEmpty} onChange={this.handleHideEmptyChange}>
                            {translate('sulu_admin.hide_empty_attributes')}
                        </Toggler>
                    </div>
                </div>
            );
        },
    },
});

decorate(ProductAttributes, {
    errors: computed,
    filter: observable,
    formInspector: computed,
    formStore: observable,
    hideEmpty: observable,
    selector: computed.struct,
});

export default ProductAttributes;
