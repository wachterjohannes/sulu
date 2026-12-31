import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Portal from '../Portal';
import snackbarContainerStyles from './snackbarContainer.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
};

export default extendable(function SnackbarContainer({children, className}: Props) {
    return (
        <Portal>
            <div className={classNames(snackbarContainerStyles.container, className)}>
                {children}
            </div>
        </Portal>
    );
});
