import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import classNames from 'classnames';
import debounce from 'debounce';
import {extendable} from '../../compat/extendable';
import itemsStyles from './items.scss';
import type {Skin} from './types';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    skin?: Skin,
};

const DEBOUNCE_TIME = 200;

interface ItemsSelf {
    childRef: HTMLUListElement | null | undefined,
    expandedWidth: number,
    parentRef: HTMLDivElement | null | undefined,
    parentWidth: number,
    props: Props,
    resizeObserver: ResizeObserver | null | undefined,
    setChildRef: (ref?: HTMLUListElement | null | undefined) => void,
    setDimensions: () => void,
    setParentRef: (ref?: HTMLDivElement | null | undefined) => void,
    showText: boolean,
}

const Items = extendable(function Items({skin, children}: Props, self: ItemsSelf) {
    const itemsClass = classNames(itemsStyles.items, skin && itemsStyles[skin]);

    return (
        <div className={itemsStyles.itemsContainer} ref={self.setParentRef}>
            <ul className={itemsClass} ref={self.setChildRef}>
                {children &&
                    React.Children.map(children as ReactElement<{showText?: boolean, skin?: Skin}>[], (item, index) => (
                        item && <li key={index}>
                            {React.cloneElement(item, {
                                ...item.props,
                                showText: self.showText,
                                skin,
                            })}
                        </li>
                    ))
                }
            </ul>
        </div>
    );
}, {
    defaultProps: {
        skin: 'light',
    },
    methods: {
        componentDidMount() {
            this.setDimensions();

            this.resizeObserver = new ResizeObserver(
                debounce(this.setDimensions, DEBOUNCE_TIME)
            );

            if (!this.parentRef) {
                return;
            }

            this.resizeObserver.observe(this.parentRef);
        },

        componentWillUnmount() {
            if (this.resizeObserver) {
                this.resizeObserver.disconnect();
            }
        },

        componentDidUpdate() {
            if (this.parentRef && this.parentWidth !== this.parentRef.offsetWidth) {
                this.parentWidth = this.parentRef.offsetWidth;
            }

            if (this.childRef && this.showText && this.expandedWidth !== this.childRef.offsetWidth) {
                this.expandedWidth = this.childRef.offsetWidth;
            }
        },

        get showText(): boolean {
            return this.parentWidth >= this.expandedWidth;
        },
    },
    setup(self) {
        self.expandedWidth = 0;
        self.parentWidth = 0;

        self.setParentRef = (ref?: HTMLDivElement | null | undefined) => {
            self.parentRef = ref;
        };

        self.setChildRef = (ref?: HTMLUListElement | null | undefined) => {
            self.childRef = ref;
        };

        self.setDimensions = action(() => {
            const {parentRef, childRef} = self;

            if (childRef && (self.showText || childRef.offsetWidth > self.expandedWidth)) {
                self.expandedWidth = childRef.offsetWidth;
            }

            if (!parentRef) {
                return;
            }

            self.parentWidth = parentRef.offsetWidth;
        });
    },
});

decorate(Items, {
    expandedWidth: observable,
    parentWidth: observable,
    componentDidUpdate: action,
    showText: computed,
});

export default Items;
