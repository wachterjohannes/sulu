import React, {Fragment} from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import CollapsibleCollection from '../../../components/CollapsibleCollection';
import FieldMarkers from '../../../components/Form/FieldMarkers';
import Icon from '../../../components/Icon';
import Table from '../../../components/Table';
import Router from '../../../services/Router';
import Field from '../../Form/Field';
import FormInspector from '../../Form/FormInspector';
import AttributeGroupTable from '../AttributeGroupTable';
import productAttributesRendererStyles from './productAttributesRenderer.scss';
import type {ReactNode} from 'react';
import type {Error, ErrorCollection, Schema, SchemaEntry} from '../../Form/types';

export type Row = {
    name: string,
    schema: SchemaEntry,
    toggle?: Row,
};

// A field named attribute_override_<id> is the override toggle of the field after it, drawn in that field's row.
const OVERRIDE_PREFIX = 'attribute_override_';

// The value of an attribute with several properties, keyed by the item names.
type ItemValues = Record<string, unknown>;

// subtitle is never set, CollapsibleConfig asks for the key
type Group = {
    id: string,
    rows: Array<Row>,
    sectionKey: string,
    subtitle?: string,
    title: string,
};

type Props = {
    allExpanded: boolean,
    data: Record<string, any>,
    disabled: boolean,
    errors: Record<string, Error | ErrorCollection>,
    filterItem: (row: Row) => boolean,
    formInspector: FormInspector,
    onChange: (name: string, value?: unknown) => void,
    onFinish: (dataPath: string, schemaPath: string) => void,
    router: Router | null | undefined,
    schema: Schema,
    toolbar?: ReactNode,
};

interface ProductAttributesRendererSelf {
    createItemChangeHandler(rowName: string): (itemName: string, itemValue?: unknown) => void,
    readonly groups: Array<Group>,
    handleCollectionChange: () => void,
    isMultilingual(schema: SchemaEntry): boolean,
    isRequired(schema: SchemaEntry): boolean,
    renderCollapsibleContent: (group: Group) => ReactNode,
    renderRow(row: Row, sectionKey: string): ReactNode,
    renderSectionItems(row: Row, sectionKey: string): ReactNode,
    renderToggle(toggle: Row, sectionKey: string): ReactNode,
    rowSchema(schema: SchemaEntry): SchemaEntry,
}

/**
 * Renders a product_attributes form as one collapsible card per attribute group with a label/field
 * row per attribute. Each row uses the form's Field, so any field type works. Values come from the
 * given form inspector, the one of the container's own store, errors from the errors map. Which rows
 * are shown is decided by the given filterItem callback, allExpanded expands or collapses all groups.
 *
 * @experimental We can not yet give BC Promise for this new container in Sulu 3.1.
 */
const ProductAttributesRenderer = extendable(function ProductAttributesRenderer(
    {allExpanded, toolbar}: Props,
    self: ProductAttributesRendererSelf
) {
    const {groups} = self;

    return (
        <Fragment>
            <CollapsibleCollection
                allExpanded={allExpanded}
                movable={false}
                onChange={self.handleCollectionChange}
                renderCollapsibleContent={self.renderCollapsibleContent}
                toolbar={toolbar}
                value={groups}
            />
            {groups.length === 0 &&
                <div className={productAttributesRendererStyles.placeholder}>
                    <Icon className={productAttributesRendererStyles.placeholderIcon} name="su-battery-low" />
                </div>
            }
        </Fragment>
    );
}, {
    setup(self) {
        self.renderCollapsibleContent = (group: Group) => {
            return (
                <AttributeGroupTable>
                    {group.rows.map((row) => self.renderRow(row, group.sectionKey))}
                </AttributeGroupTable>
            );
        };

        self.handleCollectionChange = () => {};
    },
    methods: {
        get groups(): Array<Group> {
            const {filterItem, schema} = this.props;

            return Object.keys(schema)
                .map((sectionKey) => {
                    const section = schema[sectionKey];
                    const items = section.items || {};

                    const rows: Array<Row> = [];
                    let toggle: Row | undefined;
                    Object.keys(items).forEach((name) => {
                        if (name.startsWith(OVERRIDE_PREFIX)) {
                            toggle = {name, schema: items[name]};

                            return;
                        }

                        const row: Row = {name, schema: items[name], toggle};
                        toggle = undefined;

                        if (filterItem(row)) {
                            rows.push(row);
                        }
                    });

                    return {id: sectionKey, rows, sectionKey, title: section.label || ''};
                })
                .filter((group) => group.rows.length > 0);
        },

        // The row draws the label; Form.Field would draw it a second time above the input.
        rowSchema(schema: SchemaEntry): SchemaEntry {
            const {disabled} = this.props;
            const {label, ...rest} = schema;

            return {
                ...rest,
                colSpan: 12,
                disabledCondition: disabled ? 'true' : schema.disabledCondition,
            };
        },

        renderToggle(toggle: Row, sectionKey: string) {
            const {data, errors, formInspector, onChange, onFinish, router} = this.props;
            const {name, schema} = toggle;
            const rowDataPath = '/' + name;

            return (
                <div className={productAttributesRendererStyles.toggle}>
                    <Field
                        data={data}
                        dataPath={rowDataPath}
                        error={errors[name]}
                        formInspector={formInspector}
                        name={name}
                        onChange={onChange}
                        onFinish={onFinish}
                        onSuccess={undefined}
                        router={router}
                        schema={this.rowSchema(schema)}
                        schemaPath={'/' + sectionKey + '/items/' + name}
                        value={formInspector.getValueByPath(rowDataPath)}
                    />
                </div>
            );
        },

        // The row carries the marker once, for a section when one of its items is required.
        isRequired(schema: SchemaEntry): boolean {
            const {items} = schema;

            return !!schema.required
                || (!!items && Object.keys(items).some((itemName) => !!items[itemName].required));
        },

        // Like the required marker, the row carries the multilingual marker once for all items of a section.
        isMultilingual(schema: SchemaEntry): boolean {
            const {formInspector} = this.props;
            const {items} = schema;

            if (!formInspector.localeSwitchable) {
                return true;
            }

            return schema.multilingual !== false
                && (!items || Object.keys(items).every((itemName) => items[itemName].multilingual !== false));
        },

        // A change of one item emits the whole object of its row, because the row's value is stored as one.
        createItemChangeHandler(rowName: string) {
            const {formInspector, onChange} = this.props;

            return (itemName: string, itemValue?: unknown) => {
                const rowValue = formInspector.getValueByPath('/' + rowName) as ItemValues | null | undefined;

                onChange(rowName, {...rowValue, [itemName]: itemValue});
            };
        },

        // An attribute with several properties arrives as a section; its value is one object keyed by the item names.
        renderSectionItems(row: Row, sectionKey: string) {
            const {data, disabled, errors, formInspector, onFinish, router} = this.props;
            const {name, schema} = row;
            const rowDataPath = '/' + name;
            const rowErrors = errors[name] as ErrorCollection | undefined;
            const items = schema.items || {};

            return (
                <div className={productAttributesRendererStyles.sectionItems}>
                    {Object.keys(items).map((itemName) => {
                        const itemDataPath = rowDataPath + '/' + itemName;
                        const itemSchema = items[itemName];

                        return (
                            <Field
                                data={data}
                                dataPath={itemDataPath}
                                error={rowErrors ? rowErrors[itemName] : undefined}
                                formInspector={formInspector}
                                key={itemName}
                                name={itemName}
                                onChange={this.createItemChangeHandler(name)}
                                onFinish={onFinish}
                                onSuccess={undefined}
                                router={router}
                                schema={{
                                    ...itemSchema,
                                    colSpan: 12,
                                    disabledCondition: disabled ? 'true' : itemSchema.disabledCondition,
                                    multilingual: true,
                                    required: false,
                                }}
                                schemaPath={'/' + sectionKey + '/items/' + name + '/items/' + itemName}
                                value={formInspector.getValueByPath(itemDataPath)}
                            />
                        );
                    })}
                </div>
            );
        },

        renderRow(row: Row, sectionKey: string) {
            const {data, errors, formInspector, onChange, onFinish, router} = this.props;
            const {name, schema, toggle} = row;
            const rowDataPath = '/' + name;

            return (
                <Table.Row id={name} key={name}>
                    <Table.Cell className={productAttributesRendererStyles.labelCell}>
                        <span>
                            {schema.label}
                            <FieldMarkers
                                multilingual={this.isMultilingual(schema)}
                                required={this.isRequired(schema)}
                            />
                        </span>
                    </Table.Cell>
                    <Table.Cell className={productAttributesRendererStyles.fieldCell}>
                        <div className={productAttributesRendererStyles.fieldWithToggle}>
                            <div className={productAttributesRendererStyles.field}>
                                {schema.type === 'section' && schema.items
                                    ? this.renderSectionItems(row, sectionKey)
                                    : <Field
                                        data={data}
                                        dataPath={rowDataPath}
                                        error={errors[name]}
                                        formInspector={formInspector}
                                        name={name}
                                        onChange={onChange}
                                        onFinish={onFinish}
                                        onSuccess={undefined}
                                        router={router}
                                        schema={this.rowSchema(schema)}
                                        schemaPath={'/' + sectionKey + '/items/' + name}
                                        value={formInspector.getValueByPath(rowDataPath)}
                                    />
                                }
                            </div>
                            {toggle && this.renderToggle(toggle, sectionKey)}
                        </div>
                    </Table.Cell>
                </Table.Row>
            );
        },
    },
});

decorate(ProductAttributesRenderer, {
    groups: computed,
});

export default ProductAttributesRenderer;
