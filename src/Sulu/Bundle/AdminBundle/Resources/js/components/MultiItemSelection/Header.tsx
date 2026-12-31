import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Loader from '../Loader';
import Button from './Button';
import headerStyles from './header.scss';
import type {Button as ButtonConfig} from './types';

const LOADER_SIZE = 24;

type Props<T extends string | number, U extends string | number> = {
    disabled: boolean,
    emptyList: boolean,
    label?: string,
    leftButton?: ButtonConfig<T>,
    loading: boolean,
    rightButton?: ButtonConfig<U>,
};

export default extendableGeneric(function Header<T extends string | number, U extends string | number>({
    disabled,
    emptyList,
    label,
    leftButton,
    loading,
    rightButton,
}: Props<T, U>) {
    const headerClass = classNames(
        headerStyles.header,
        {
            [headerStyles.disabled]: disabled,
            [headerStyles.emptyList]: emptyList,
        }
    );

    return (
        <div className={headerClass}>
            {leftButton &&
                <Button {...leftButton} location="left" />
            }
            <div className={headerStyles.label}>
                {loading
                    ? <div className={headerStyles.loader}>
                        <Loader size={LOADER_SIZE} />
                    </div>
                    : label
                }
            </div>
            {rightButton &&
                <Button {...rightButton} location="right" />
            }
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
        emptyList: true,
    },
});
