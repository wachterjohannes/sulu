import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import loaderStyles from './loader.scss';

type Props = {
    className?: string,
    size: number,
};

export default extendable(function Loader({className, size}: Props) {
    return (
        <div className={classNames(loaderStyles.spinner, className)} style={{width: size, height: size}}>
            <div className={loaderStyles.doubleBounce1} />
            <div className={loaderStyles.doubleBounce2} />
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        size: 40,
    },
});
