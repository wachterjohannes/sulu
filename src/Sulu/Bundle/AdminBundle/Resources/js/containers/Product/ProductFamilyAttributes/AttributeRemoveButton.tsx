import React from 'react';
import {extendable} from '../../../compat/extendable';
import {translate} from '../../../utils/Translator';
import Icon from '../../../components/Icon';
import Table from '../../../components/Table';
import attributeGroupTableStyles from '../AttributeGroupTable/attributeGroupTable.scss';

type Props = {
    id: string,
    onClick: (id: string) => void,
};

interface AttributeRemoveButtonSelf {
    handleClick: () => void,
}

export default extendable(function AttributeRemoveButton(props: Props, self: AttributeRemoveButtonSelf) {
    const label = translate('sulu_admin.delete');

    return (
        <Table.Cell className={attributeGroupTableStyles.removeCell}>
            <button
                aria-label={label}
                className={attributeGroupTableStyles.removeButton}
                onClick={self.handleClick}
                title={label}
                type="button"
            >
                <Icon aria-hidden={true} name="su-trash-alt" />
            </button>
        </Table.Cell>
    );
}, {
    setup(self) {
        self.handleClick = () => {
            const {id, onClick} = self.props;

            onClick(id);
        };
    },
});
