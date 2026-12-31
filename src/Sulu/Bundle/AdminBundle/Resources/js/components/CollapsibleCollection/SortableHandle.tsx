import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import sortableHandleStyles from './sortableHandle.scss';

export default extendable(function SortableHandle() {
    return <Icon className={sortableHandleStyles.sortableHandle} name="su-more" />;
});
