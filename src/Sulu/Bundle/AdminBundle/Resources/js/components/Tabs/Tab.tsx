import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import tabStyles from './tab.scss';
import type {ReactElement} from 'react';
import type {Type} from './types';

type Props = {
    badges: ReactElement<any>[],
    children: string,
    hidden: boolean,
    index?: number,
    navigationId?: string,
    onClick?: (index?: number | null | undefined) => void,
    selected: boolean,
    tabRef?: (index?: number | null | undefined, ref?: HTMLLIElement | null | undefined) => void,
    type?: Type,
};

interface TabSelf {
    handleClick: () => void,
    props: Props,
    setTabRef: (ref?: HTMLLIElement | null | undefined) => void,
}

export default extendable(function Tab({
    badges,
    children,
    hidden,
    navigationId,
    type,
    selected,
}: Props, self: TabSelf) {
    const tabClass = classNames(
        tabStyles.tab,
        type && tabStyles[type],
        {
            [tabStyles.hidden]: hidden,
            [tabStyles.selected]: selected,
        }
    );

    return (
        <li className={tabClass} ref={self.setTabRef}>
            <button
                data-sulu-block-id={navigationId}
                disabled={selected}
                onClick={self.handleClick}
                title={children}
                type="button"
            >
                {children}
                {!!badges && !!badges.length &&
                    <div className={tabStyles.badges}>
                        {badges}
                    </div>
                }
            </button>
        </li>
    );
}, {
    defaultProps: {
        badges: [],
        hidden: false,
        selected: false,
    },
    setup(self) {
        self.setTabRef = (ref?: HTMLLIElement | null | undefined) => {
            const {index, tabRef} = self.props;

            if (tabRef) {
                tabRef(index, ref);
            }
        };

        self.handleClick = () => {
            const {index, onClick} = self.props;

            if (onClick) {
                onClick(index);
            }
        };
    },
});
