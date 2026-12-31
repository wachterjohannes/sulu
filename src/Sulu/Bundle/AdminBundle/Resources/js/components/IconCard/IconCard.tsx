import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import iconCardStyle from './iconCard.scss';

type Props = {
    content: string,
    id: string,
    isSelected: boolean,
    onClick?: (id: string) => void,
};

interface IconCardSelf {
    handleClick: () => void,
}

export default extendable(function IconCard({content, id, isSelected}: Props, self: IconCardSelf) {
    const contentClass = classNames(
        iconCardStyle.iconCardContent,
        {
            [iconCardStyle.isSelected]: isSelected,
        }
    );

    return (
        <div
            className={iconCardStyle.iconCard}
            onClick={self.handleClick}
            role="button"
            tabIndex={0}
        >
            <div className={contentClass}>
                <div dangerouslySetInnerHTML={{__html: content}} />

                <div className={iconCardStyle.iconCardTitle}>
                    {id}
                </div>
            </div>
        </div>
    );
}, {
    setup(self) {
        self.handleClick = () => self.props.onClick?.(self.props.id);
    },
});
