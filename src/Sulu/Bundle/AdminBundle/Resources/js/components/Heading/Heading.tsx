import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import headingStyles from './heading.scss';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    description?: string | null | undefined,
    icon?: string | null | undefined,
    label?: string | null | undefined,
};

export default extendable(function Heading({children, description, icon, label}: Props) {
    return (
        <>
            <div className={headingStyles.line}>
                {icon && <Icon className={headingStyles.icon} name={icon} />}
                {label && <div className={headingStyles.label}>{label}</div>}
                {children}
            </div>
            {description &&
                <div className={headingStyles.description}>
                    {description}
                </div>
            }
        </>
    );
}, {
    alwaysRenders: true,
});
