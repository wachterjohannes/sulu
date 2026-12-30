import React from 'react';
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

export default class FieldRenderer extends React.Component<Props> {
    static defaultProps = {
        showAllErrors: false,
    };

    handleChange = (name: string, value?: any, context?: ChangeContext) => {
        const {index, onChange} = this.props;
        onChange(index, name, value, context);
    };

    render() {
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
        } = this.props;

        return (
            <Renderer
                data={data}
                dataPath={dataPath}
                errors={errors}
                formInspector={formInspector}
                onChange={this.handleChange}
                onFieldFinish={onFieldFinish}
                onSuccess={onSuccess}
                router={router}
                schema={schema}
                schemaPath={schemaPath}
                showAllErrors={showAllErrors}
                value={value}
            />
        );
    }
}
