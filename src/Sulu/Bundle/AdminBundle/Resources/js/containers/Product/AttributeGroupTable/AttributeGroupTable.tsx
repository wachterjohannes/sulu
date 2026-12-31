import React from 'react';
import {extendable} from '../../../compat/extendable';
import Table from '../../../components/Table';
import attributeGroupTableStyles from './attributeGroupTable.scss';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    headerCells?: Array<ReactElement>,
};

/**
 * @experimental We can not yet give BC Promise for this new container in Sulu 3.1.
 */
export default extendable(function AttributeGroupTable({children, headerCells}: Props) {
    return (
        <div className={attributeGroupTableStyles.table}>
            <Table skin="flat">
                {headerCells
                    ? <Table.Header>{headerCells}</Table.Header>
                    : null
                }
                <Table.Body>
                    {children}
                </Table.Body>
            </Table>
        </div>
    );
}, {
    alwaysRenders: true,
});
