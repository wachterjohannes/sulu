import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import ghostIndicatorStyles from './ghostIndicator.scss';

type Props = {
    className?: string,
    locale: string,
};

export default extendable(function GhostIndicator({className, locale}: Props) {
    return <span className={classNames(ghostIndicatorStyles.ghostIndicator, className)}>{locale}</span>;
}, {
    alwaysRenders: true,
});
