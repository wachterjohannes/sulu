import {action, decorate, observable} from 'mobx';
import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Column from './Column';
import Item from './Item';
import Toolbar from './Toolbar';
import columnListStyles from './columnList.scss';
import type {ToolbarItemConfig} from './types';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    onItemClick: (id: string | number) => void,
    onItemDoubleClick?: ((id: string | number) => void) | null | undefined,
    toolbarItemsProvider: (index: number) => Array<ToolbarItemConfig> | null | undefined,
};

const ColumnList = extendable(function ColumnList(props: Props, self) {
    const {children} = props;
    const toolbarPosition = -self.scrollPosition + self.activeColumnIndex * self.columnWidth;

    const columnListContainerClass = classNames(
        columnListStyles.columnListContainer,
        {
            [columnListStyles.firstVisibleColumnActive]: toolbarPosition <= 0,
            [columnListStyles.lastVisibleColumnActive]: toolbarPosition >= self.containerWidth - self.columnWidth,
        }
    );

    const toolbarItems = props.toolbarItemsProvider(self.activeColumnIndex);

    return (
        <div className={columnListStyles.columnListToolbarContainer}>
            {!!toolbarItems &&
                <div className={columnListStyles.toolbarContainer} style={{marginLeft: toolbarPosition}}>
                    {!!toolbarItems.length &&
                        <Toolbar
                            toolbarItems={toolbarItems}
                            toolbarRef={self.setToolbarRef}
                        />
                    }
                </div>
            }
            <div className={columnListContainerClass} ref={self.setContainerRef}>
                <div className={columnListStyles.columnList}>
                    {self.cloneColumns(children)}
                </div>
            </div>
        </div>
    );
}, {
    setup(self) {
        self.activeColumnIndex = 0;
        self.scrollPosition = 0;

        self.setContainerRef = (ref?: HTMLDivElement | null | undefined) => {
            if (!ref) {
                return;
            }

            self.container = ref;
        };

        self.setToolbarRef = (ref?: HTMLDivElement | null | undefined) => {
            if (!ref) {
                return;
            }

            self.toolbar = ref;
        };

        self.handleScroll = action(() => {
            self.scrollPosition = self.container.scrollLeft;
        });

        self.handleActive = action((index?: number) => {
            if (index === undefined) {
                return;
            }

            self.activeColumnIndex = index;
        });

        self.cloneColumns = (originalColumns: ReactNode) => {
            const {onItemClick, onItemDoubleClick} = self.props;
            const scrolling = self.containerScrolling;

            return React.Children.map(originalColumns as Array<ReactElement<any>>, (column, index) => {
                return React.cloneElement(
                    column,
                    {
                        index,
                        onActive: self.handleActive,
                        onItemClick,
                        onItemDoubleClick,
                        scrolling,
                    }
                );
            });
        };
    },
    methods: {
        componentDidMount() {
            this.container.addEventListener('scroll', this.handleScroll);
        },

        componentWillUnmount() {
            this.container.removeEventListener('scroll', this.handleScroll);
        },

        componentDidUpdate(prevProps: Props) {
            const {children} = this.props;
            if (this.activeColumnIndex >= React.Children.count(children)) {
                this.activeColumnIndex = 0;
            }

            if (this.container && this.props.children !== prevProps.children) {
                this.container.scrollLeft = this.columnWidth * (React.Children.count(children) - 1);
            }
        },

        get columnWidth(): number {
            const columnWidth = parseInt(columnListStyles.columnWidth);

            if (isNaN(columnWidth)) {
                return 0;
            }

            return columnWidth;
        },

        get containerWidth(): number {
            if (!this.container) {
                return 0;
            }

            return this.container.clientWidth;
        },

        get containerScrollWidth(): number {
            if (!this.container) {
                return 0;
            }

            return this.container.scrollWidth;
        },

        get containerScrolling(): boolean {
            return this.containerWidth < this.containerScrollWidth;
        },
    },
    statics: {
        Column,
        Item,
    },
});

decorate(ColumnList, {
    activeColumnIndex: observable,
    scrollPosition: observable,
    componentDidUpdate: action,
});

export default ColumnList;
