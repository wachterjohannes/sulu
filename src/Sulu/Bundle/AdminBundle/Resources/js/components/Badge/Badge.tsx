import React from 'react';
import {extendable} from '../../compat/extendable';
import badgeStyles from './badge.scss';

type Props = {
    children: string,
};

export default extendable(function Badge({children}: Props) {
    return (
        <div className={badgeStyles.badge}>
            {children}
        </div>
    );
});
