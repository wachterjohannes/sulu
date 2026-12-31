import React from 'react';
import {extendable} from '../../compat/extendable';
import collapsedTabStyles from './collapsedTab.scss';

type Props = {
    children: string,
    index: number,
    onClick: (index: number) => void,
};

interface CollapsedTabSelf {
    handleClick: () => void,
    props: Props,
}

export default extendable(function CollapsedTab({
    children,
}: Props, self: CollapsedTabSelf) {
    return (
        <li className={collapsedTabStyles.collapsedTab}>
            <button
                onClick={self.handleClick}
                title={children}
                type="button"
            >
                {children}
            </button>
        </li>
    );
}, {
    setup(self) {
        self.handleClick = () => {
            const {
                index,
                onClick,
            } = self.props;

            onClick(index);
        };
    },
});
