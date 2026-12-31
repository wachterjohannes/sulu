import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Loader from '../Loader';
import Item from './Item';
import columnStyles from './column.scss';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    index?: number,
    loading: boolean,
    onActive?: ((index?: number) => void) | null | undefined,
    onItemClick?: ((id: string | number) => void) | null | undefined,
    onItemDoubleClick?: ((id: string | number) => void) | null | undefined,
    /** @ignore */
    scrolling: boolean,
};

export default extendable(function Column(props: Props, self) {
    const {children, loading, scrolling} = props;

    const columnClass = classNames(
        columnStyles.column,
        {
            [columnStyles.scrolling]: scrolling,
        }
    );

    return (
        <div className={columnClass} onMouseEnter={self.handleMouseEnter} role="button">
            {loading ?
                <div className={columnStyles.loader}>
                    <Loader />
                </div>
                : self.cloneItems(children)
            }
        </div>
    );
}, {
    defaultProps: {
        loading: false,
        scrolling: false,
    },
    setup(self) {
        self.cloneItems = (originalItems?: ReactNode) => {
            if (!originalItems) {
                return null;
            }

            const {onItemClick, onItemDoubleClick} = self.props;

            return React.Children.map(originalItems as Array<ReactElement<any>>, (column) => {
                return React.cloneElement(
                    column,
                    {
                        onClick: onItemClick,
                        onDoubleClick: onItemDoubleClick,
                    }
                );
            });
        };

        self.handleMouseEnter = () => {
            const {index, onActive} = self.props;

            if (!onActive) {
                return;
            }

            onActive(index);
        };
    },
});
