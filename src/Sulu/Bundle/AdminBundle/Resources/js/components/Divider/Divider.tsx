import React from 'react';
import {extendable} from '../../compat/extendable';
import dividerStyles from './divider.scss';

type Props = {
    children?: string,
};

export default extendable(function Divider({children}: Props) {
    return (
        <div className={dividerStyles.divider}>
            {children}
        </div>
    );
});
