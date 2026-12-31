import React from 'react';
import {extendable} from '../../compat/extendable';
import sectionStyles from './section.scss';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    title?: string,
};

export default extendable(function Section(props: Props) {
    const {
        children,
        title,
    } = props;

    return (
        <div className={sectionStyles.section}>
            {title &&
                <div className={sectionStyles.title}>{title}</div>
            }
            <div className={sectionStyles.children}>
                {children}
            </div>
        </div>
    );
});
