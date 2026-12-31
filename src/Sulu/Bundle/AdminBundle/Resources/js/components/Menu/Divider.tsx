import React from 'react';
import {extendable} from '../../compat/extendable';
import dividerStyles from './divider.scss';

export default extendable(function Divider() {
    return <li className={dividerStyles.divider} />;
});
