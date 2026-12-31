import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Form, Icon} from 'sulu-admin-bundle/components';
import fieldStyles from './field.scss';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    children: ReactNode,
    index: number,
    label?: string,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    type: number,
    types: FormFieldTypes,
};

interface FieldSelf {
    handleRemove: () => void,
    handleTypeChange: (type: number) => void,
}

export default extendable(function Field(props: Props, self: FieldSelf) {
    const {children, label, type, types} = props;

    return (
        <Form.Field colSpan={6} label={label} onTypeChange={self.handleTypeChange} type={type} types={types}>
            <div className={fieldStyles.field}>
                {children}
                <Icon className={fieldStyles.removeIcon} name="su-trash-alt" onClick={self.handleRemove} />
            </div>
        </Form.Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleRemove = () => {
            const {index, onRemove} = self.props;
            onRemove(index);
        };

        self.handleTypeChange = (type: number) => {
            const {index, onTypeChange} = self.props;
            onTypeChange(index, type);
        };
    },
});
