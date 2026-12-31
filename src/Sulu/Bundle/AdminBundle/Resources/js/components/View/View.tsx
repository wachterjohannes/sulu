import React from 'react';
import {extendable} from '../../compat/extendable';
import viewStyles from './view.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
};

export default extendable(function View({children}: Props) {
    return (
        <div className={viewStyles.view}>
            {children}
        </div>
    );
}, {
    alwaysRenders: true,
});
