import React from 'react';
import {extendable} from '../../../compat/extendable';
import Router from '../../../services/Router';
import Table from '../../../components/Table';
import fieldRegistry from '../../Form/registries/fieldRegistry';
import FormInspector from '../../Form/FormInspector';
import attributeGroupTableStyles from '../AttributeGroupTable/attributeGroupTable.scss';
import type {Entry, FieldColumn} from '../types';

type Props = {
    column: FieldColumn,
    dataPath: string,
    disabled: boolean,
    entry: Entry,
    formInspector: FormInspector,
    onChange: (id: string, name: string, value: unknown) => void,
    router: Router | null | undefined,
    schemaPath: string,
};

interface AttributeFieldCellSelf {
    handleChange: (value: unknown) => void,
    handleFinish: () => void,
}

/**
 * One cell of the attribute table, rendered by the field type the column declares.
 *
 * @experimental We can not yet give BC Promise for this new container in Sulu 3.1.
 */
export default extendable(function AttributeFieldCell(props: Props, self: AttributeFieldCellSelf) {
    const {column, dataPath, disabled, entry, formInspector, router, schemaPath} = props;
    const FieldType = fieldRegistry.get(column.type);

    return (
        <Table.Cell className={attributeGroupTableStyles.fieldCell}>
            <FieldType
                data={entry}
                dataPath={dataPath + '/' + entry.id + '/' + column.name}
                defaultType={undefined}
                disabled={disabled}
                error={undefined}
                fieldTypeOptions={fieldRegistry.getOptions(column.type)}
                formInspector={formInspector}
                label={column.name}
                maxOccurs={undefined}
                minOccurs={undefined}
                onChange={self.handleChange}
                onFinish={self.handleFinish}
                onSuccess={undefined}
                router={router}
                schemaOptions={column.schemaOptions || {}}
                schemaPath={schemaPath + '/' + column.name}
                showAllErrors={false}
                types={undefined}
                value={entry[column.name as keyof Entry]}
            />
        </Table.Cell>
    );
}, {
    setup(self) {
        self.handleChange = (value: unknown) => {
            const {column, entry, onChange} = self.props;

            onChange(entry.id, column.name, value);
        };

        // The parent field finishes on every change, so the cell has nothing left to do.
        self.handleFinish = () => {};
    },
});
