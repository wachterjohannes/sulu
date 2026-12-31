import React from 'react';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import Button from '../Button';
import Card from '../Card';
import cardCollectionStyles from './cardCollection.scss';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children?: ReactNode | false,
    onAdd?: () => void,
    onEdit?: (index: number) => void,
    onRemove?: (index: number) => void,
};

export default extendable(function CardCollection({children, onAdd, onEdit, onRemove}: Props) {
    return (
        <>
            <section className={cardCollectionStyles.cards}>
                {children && React.Children.map(children as Array<ReactElement<any>>, (child, index) => (
                    <div className={cardCollectionStyles.card} key={index}>
                        {React.cloneElement(child, {id: index, onEdit, onRemove})}
                    </div>
                ))}
            </section>
            <div className={cardCollectionStyles.addButtonContainer}>
                <Button
                    icon="su-plus"
                    onClick={onAdd}
                    skin="secondary"
                >
                    {translate('sulu_admin.add')}
                </Button>
            </div>
        </>
    );
}, {
    alwaysRenders: true,
    statics: {Card},
});
