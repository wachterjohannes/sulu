import React from 'react';
import {extendable} from '../../compat/extendable';
import Router from '../../services/Router';
import {FormInspector, Renderer} from '../Form';
import type {ChangeContext, ErrorCollection} from '../Form/types';
import type {Schema} from '../Form';

type Props = {
    data: Record<string, any>,
    dataPath: string,
    errors?: ErrorCollection,
    formInspector: FormInspector,
    index: number,
    onChange: (index: number, name: string, value?: any, context?: ChangeContext) => void,
    onFieldFinish: (() => void) | null | undefined,
    onSuccess: (() => void) | null | undefined,
    router: Router | null | undefined,
    schema: Schema,
    schemaPath: string,
    showAllErrors: boolean,
    value: Record<string, any>,
};

interface FieldRendererSelf {
    handleChange: (name: string, value?: any, context?: ChangeContext) => void,
}

export default extendable(function FieldRenderer(props: Props, self: FieldRendererSelf) {
    const {
        data,
        dataPath,
        errors,
        formInspector,
        onFieldFinish,
        onSuccess,
        router,
        schema,
        schemaPath,
        showAllErrors,
        value,
    } = props;

    return (
        <Renderer
            data={data}
            dataPath={dataPath}
            errors={errors}
            formInspector={formInspector}
            onChange={self.handleChange}
            onFieldFinish={onFieldFinish}
            onSuccess={onSuccess}
            router={router}
            schema={schema}
            schemaPath={schemaPath}
            showAllErrors={showAllErrors}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        showAllErrors: false,
    },
    setup(self) {
        self.handleChange = (name: string, value?: any, context?: ChangeContext) => {
            const {index, onChange} = self.props;
            onChange(index, name, value, context);
        };
    },
});
