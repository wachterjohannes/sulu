import React from 'react';
import {extendable} from '../../compat/extendable';
import dividerStyles from './divider.scss';

type Props = {
    children?: string,
    description?: string,
};

export default extendable(function Divider({children, description}: Props) {
    return (
        <>
            <div className={dividerStyles.divider}>
                {children}
            </div>
            {description &&
                <div className={dividerStyles.description}>
                    {description}
                </div>
            }
        </>
    );
});
