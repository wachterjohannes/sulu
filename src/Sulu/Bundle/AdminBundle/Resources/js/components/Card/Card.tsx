import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import cardStyles from './card.scss';
import type {ReactNode} from 'react';

type Props<T> = {
    children: ReactNode,
    id?: T,
    onEdit?: (arg0?: T | null | undefined) => void,
    onRemove?: (arg0?: T | null | undefined) => void,
};

export default extendableGeneric(function Card<T extends string | number>(props: Props<T>, ...[self]: Array<any>) {
    const {children, onEdit, onRemove} = props;

    return (
        <section className={cardStyles.card}>
            <div className={cardStyles.icons}>
                {onEdit && <Icon name="su-pen" onClick={self.handleEditClick} />}
                {onRemove && <Icon name="su-trash-alt" onClick={self.handleRemoveClick} />}
            </div>
            {children}
        </section>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleEditClick = () => {
            const {id, onEdit} = self.props;

            if (onEdit) {
                onEdit(id);
            }
        };

        self.handleRemoveClick = () => {
            const {id, onRemove} = self.props;

            if (onRemove) {
                onRemove(id);
            }
        };
    },
});
