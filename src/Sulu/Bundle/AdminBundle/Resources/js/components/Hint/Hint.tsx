import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import hintStyles from './hint.scss';

type Props = {
    icon: string,
    title: string,
};

export default extendable(function Hint({icon, title}: Props) {
    return (
        <div className={hintStyles.hint}>
            <div className={hintStyles.hintIcon}>
                <Icon name={icon} />
            </div>
            {title}
        </div>
    );
}, {
    alwaysRenders: true,
});
