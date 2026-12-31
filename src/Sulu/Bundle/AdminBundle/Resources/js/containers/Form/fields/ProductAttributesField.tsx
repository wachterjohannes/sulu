import React from 'react';
import {extendable} from '../../../compat/extendable';
import ProductAttributes from '../../Product/ProductAttributes';
import type {FieldTypeProps} from '../../../types';

type Props = FieldTypeProps<Record<string, unknown> | null | undefined>;

interface ProductAttributesFieldSelf {
    handleChange: (value: Record<string, unknown>) => void,
    handleFinish: (rowDataPath: string, rowSchemaPath: string) => void,
}

/**
 * @experimental We can not yet give BC Promise for this new field type in Sulu 3.1.
 */
export default extendable(function ProductAttributesField(props: Props, self: ProductAttributesFieldSelf) {
    const {
        dataPath,
        disabled,
        error,
        formInspector,
        router,
        schemaPath,
        schemaOptions: {
            variant: {
                value: variant,
            } = {},
        } = {},
        showAllErrors,
        value,
    } = props;

    if (variant !== undefined && typeof variant !== 'boolean') {
        throw new Error('The "variant" schema option must be a boolean if given!');
    }

    return (
        <ProductAttributes
            dataPath={dataPath}
            disabled={!!disabled}
            error={error}
            formInspector={formInspector}
            onChange={self.handleChange}
            onFinish={self.handleFinish}
            router={router}
            schemaPath={schemaPath}
            showAllErrors={showAllErrors}
            value={value}
            variant={!!variant}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value: Record<string, unknown>) => {
            self.props.onChange(value);
        };

        self.handleFinish = (rowDataPath: string, rowSchemaPath: string) => {
            self.props.onFinish(rowDataPath, rowSchemaPath);
        };
    },
});
