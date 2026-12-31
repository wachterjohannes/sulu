import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import classNames from 'classnames';
import debounce from 'debounce';
import {extendable} from '../../compat/extendable';
import Popover from '../Popover';
import Icon from '../Icon';
import Tab from './Tab';
import CollapsedTabList from './CollapsedTabList';
import CollapsedTab from './CollapsedTab';
import tabsStyles from './tabs.scss';
import type {Type} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
    onSelect: (tabIndex: number) => void,
    selectedIndex: number | null | undefined,
    type?: Type,
};

const DEBOUNCE_TIME = 200;

type TabElement = ReactElement<ComponentProps<typeof Tab>>;

interface TabsSelf {
    changeTab: (selectedTabIndex?: number | null | undefined) => void,
    childIndices: number[],
    collapsedTabIndices: number[],
    createCollapsedTabItems: (tabs: TabElement[], indices: number[]) => ReactElement[],
    createCollapsedTabs: () => ReactElement[],
    createTabItems: (tabs: TabElement[], indices: number[], hidden: boolean) => TabElement[],
    createTabs: () => TabElement[],
    dropdownButtonRef: HTMLButtonElement | null | undefined,
    dropdownOpen: boolean,
    handleCollapsedTabClick: (selectedTabIndex: number) => void,
    handleDropdownClose: () => void,
    handleDropdownToggle: () => void,
    handleTabClick: (selectedTabIndex?: number | null | undefined) => void,
    hasCollapsedTabs: boolean,
    isSelected: (tabIndex: number) => boolean,
    lastSelectedIndex: number | null | undefined,
    props: Props,
    resizeObserver: ResizeObserver | null | undefined,
    setDimensions: () => void,
    setDropdownButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    setTabRef: (index?: number | null | undefined, ref?: HTMLLIElement | null | undefined) => void,
    setTabsContainerRef: (ref?: HTMLUListElement | null | undefined) => void,
    setTabsContainerWidth: () => void,
    setTabsContainerWrapperRef: (ref?: HTMLDivElement | null | undefined) => void,
    setTabsContainerWrapperWidth: () => void,
    setTabsRef: (ref?: HTMLDivElement | null | undefined) => void,
    setTabsWidth: () => void,
    tabRefs: Map<number, HTMLLIElement | null | undefined>,
    tabsContainerRef: HTMLUListElement | null | undefined,
    tabsContainerWidth: number,
    tabsContainerWrapperRef: HTMLDivElement | null | undefined,
    tabsContainerWrapperWidth: number,
    tabsRef: HTMLDivElement | null | undefined,
    tabsWidth: number,
    tabWidths: Map<number, number>,
    updateTabWidths: () => void,
    visibleTabIndices: number[],
}

const Tabs = extendable(function Tabs({
    type,
    className,
}: Props, self: TabsSelf) {
    const tabsClass = classNames(
        tabsStyles.tabs,
        type && tabsStyles[type],
        className
    );

    return (
        <div className={tabsClass} ref={self.setTabsRef}>
            <div className={tabsStyles.tabsContainerWrapper} ref={self.setTabsContainerWrapperRef}>
                <ul className={tabsStyles.tabsContainer} ref={self.setTabsContainerRef}>
                    {self.createTabs()}
                </ul>
            </div>

            {self.hasCollapsedTabs &&
                <React.Fragment>
                    <button
                        className={tabsStyles.button}
                        onClick={self.handleDropdownToggle}
                        ref={self.setDropdownButtonRef}
                        type="button"
                    >
                        <Icon name="su-more-horizontal" />
                    </button>

                    <Popover
                        anchorElement={self.dropdownButtonRef || undefined}
                        onClose={self.handleDropdownClose}
                        open={self.dropdownOpen}
                    >
                        {
                            (setPopoverRef, styles) => (
                                <div ref={setPopoverRef} style={styles}>
                                    <CollapsedTabList type={type}>
                                        {self.createCollapsedTabs()}
                                    </CollapsedTabList>
                                </div>
                            )
                        }
                    </Popover>
                </React.Fragment>
            }
        </div>
    );
}, {
    methods: {
        componentDidMount() {
            this.setDimensions();

            this.resizeObserver = new ResizeObserver(
                debounce(this.setDimensions, DEBOUNCE_TIME)
            );

            if (this.tabsContainerWrapperRef) {
                this.resizeObserver.observe(this.tabsContainerWrapperRef);
            }

            if (this.tabsContainerRef) {
                this.resizeObserver.observe(this.tabsContainerRef);
            }
        },

        componentWillUnmount() {
            if (this.resizeObserver) {
                this.resizeObserver.disconnect();
            }
        },

        isSelected(tabIndex: number) {
            return tabIndex === this.props.selectedIndex;
        },

        get childIndices(): number[] {
            const {children} = this.props;

            return React.Children.map(children, (child, index) => index) || [];
        },

        get visibleTabIndices(): number[] {
            if (this.tabsContainerWidth <= this.tabsWidth) {
                return this.childIndices;
            }

            const {selectedIndex} = this.props;

            let visibleWidth = 0;
            let visibleTabIndices: number[] = [];

            const childIndices = this.childIndices;

            // Sorts childIndices in it's natural order, except that the element with selectedIndex is positioned at the
            // first place and the element with lastSelectedIndex is positioned at the second place.
            // This ensures that those two elements will always be visible.
            childIndices.sort((a, b) => {
                if (a === selectedIndex) {
                    return -1;
                }

                if (b === selectedIndex) {
                    return 1;
                }

                if (a === this.lastSelectedIndex) {
                    return -1;
                }

                if (b === this.lastSelectedIndex) {
                    return 1;
                }

                return a - b;
            });

            for (const index of childIndices) {
                const nextWidth = this.tabWidths.get(index);

                if (undefined === nextWidth) {
                    if (visibleTabIndices.length > 0) {
                        break;
                    }

                    return this.childIndices;
                }

                if (visibleWidth + nextWidth > this.tabsContainerWrapperWidth) {
                    break;
                }

                visibleWidth += nextWidth;
                visibleTabIndices = [...visibleTabIndices, index];
            }

            // Since visibleTabIndices contains only the indices of the elements that can be fully shown and both,
            // selectedIndex and lastSelectedIndex are still positioned at the very beginning of the array, we need to
            // reset the sorting so the elements have the correct order again.
            visibleTabIndices.sort((a, b) => a - b);

            return visibleTabIndices;
        },

        get collapsedTabIndices(): number[] {
            const visibleTabIndices = this.visibleTabIndices;

            return this.childIndices.filter((index) => !visibleTabIndices.includes(index));
        },

        get hasCollapsedTabs(): boolean {
            return this.collapsedTabIndices.length > 0;
        },

        createTabItems(tabs: TabElement[], indices: number[], hidden: boolean) {
            const {type} = this.props;

            return React.Children.map(tabs, (tab, localIndex) => {
                const index = indices[localIndex];

                if (!tab) {
                    return null;
                }

                const selected = this.isSelected(index);

                return React.cloneElement(
                    tab,
                    {
                        ...tab.props,
                        hidden,
                        index,
                        selected,
                        type,
                        onClick: this.handleTabClick,
                        tabRef: this.setTabRef,
                    }
                );
            });
        },

        createCollapsedTabItems(tabs: TabElement[], indices: number[]) {
            return React.Children.map(tabs, (tab, localIndex) => {
                const index = indices[localIndex];

                if (!tab) {
                    return null;
                }

                return (
                    <CollapsedTab
                        index={index}
                        key={index}
                        onClick={this.handleCollapsedTabClick}
                    >
                        {tab.props.children}
                    </CollapsedTab>
                );
            });
        },
    },
    setup(self) {
        self.tabsWidth = 0;
        self.tabsContainerWrapperWidth = 0;

        self.tabsContainerWidth = 0;
        self.tabWidths = new Map();

        self.tabRefs = new Map();
        self.dropdownOpen = false;

        self.setTabsRef = (ref?: HTMLDivElement | null | undefined) => {
            self.tabsRef = ref;
        };

        self.setTabsContainerWrapperRef = (ref?: HTMLDivElement | null | undefined) => {
            self.tabsContainerWrapperRef = ref;
        };

        self.setTabsContainerRef = (ref?: HTMLUListElement | null | undefined) => {
            self.tabsContainerRef = ref;
        };

        self.setDropdownButtonRef = (ref?: HTMLButtonElement | null | undefined) => {
            self.dropdownButtonRef = ref;
        };

        self.setTabsWidth = action(() => {
            if (!self.tabsRef) {
                return;
            }

            const width = self.tabsRef.offsetWidth;
            const style = window.getComputedStyle(self.tabsRef);
            if (self.tabsWidth !== width) {
                self.tabsWidth = width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            }
        });

        self.setTabsContainerWrapperWidth = action(() => {
            if (!self.tabsContainerWrapperRef) {
                return;
            }

            const width = self.tabsContainerWrapperRef.offsetWidth;
            if (self.tabsContainerWrapperWidth !== width) {
                self.tabsContainerWrapperWidth = width;
            }
        });

        self.setTabsContainerWidth = action(() => {
            if (!self.tabsContainerRef) {
                return;
            }

            const width = self.tabsContainerRef.offsetWidth;
            if (self.tabsContainerWidth !== width) {
                self.tabsContainerWidth = width;
            }
        });

        self.updateTabWidths = action(() => {
            self.tabRefs.forEach((ref, key) => {
                if (!ref) {
                    return;
                }

                const width = ref.offsetWidth;
                if (self.tabWidths.get(key) !== width) {
                    self.tabWidths.set(key, width);
                }
            });
        });

        self.setDimensions = () => {
            self.setTabsWidth();
            self.setTabsContainerWrapperWidth();
            self.setTabsContainerWidth();
            self.updateTabWidths();
        };

        self.setTabRef = action((
            index?: number | null | undefined,
            ref?: HTMLLIElement | null | undefined
        ) => {
            if (index !== undefined && index !== null && self.tabRefs.get(index) !== ref) {
                self.tabRefs.set(index, ref);
            }
        });

        self.handleDropdownToggle = action(() => {
            self.dropdownOpen = !self.dropdownOpen;
        });

        self.handleDropdownClose = action(() => {
            self.dropdownOpen = false;
        });

        self.changeTab = (selectedTabIndex?: number | null | undefined) => {
            if (selectedTabIndex !== undefined && selectedTabIndex !== null) {
                self.props.onSelect(selectedTabIndex);
            }
        };

        self.handleTabClick = (selectedTabIndex?: number | null | undefined) => {
            self.changeTab(selectedTabIndex);
        };

        self.handleCollapsedTabClick = action((selectedTabIndex: number) => {
            self.dropdownOpen = false;
            self.lastSelectedIndex = selectedTabIndex;

            self.changeTab(selectedTabIndex);
        });

        self.createTabs = () => {
            const {children} = self.props;
            const {visibleTabIndices, collapsedTabIndices} = self;

            return [
                ...self.createTabItems(
                    (React.Children.toArray(children) as TabElement[]).filter(
                        (child, index) => visibleTabIndices.includes(index)
                    ),
                    visibleTabIndices,
                    false
                ),
                ...self.createTabItems(
                    (React.Children.toArray(children) as TabElement[]).filter(
                        (child, index) => collapsedTabIndices.includes(index)
                    ),
                    collapsedTabIndices,
                    true
                ),
            ];
        };

        self.createCollapsedTabs = () => {
            const {children} = self.props;
            const {collapsedTabIndices} = self;

            return self.createCollapsedTabItems(
                (React.Children.toArray(children) as TabElement[])
                    .filter((child, index) => collapsedTabIndices.includes(index)),
                collapsedTabIndices
            );
        };
    },
    statics: {
        Tab,
    },
});

decorate(Tabs, {
    tabsWidth: observable,
    tabsContainerWrapperWidth: observable,
    tabsContainerWidth: observable,
    tabWidths: observable,
    tabRefs: observable,
    dropdownOpen: observable,
    lastSelectedIndex: observable,
    visibleTabIndices: computed,
    collapsedTabIndices: computed,
    hasCollapsedTabs: computed,
});

export default Tabs;
