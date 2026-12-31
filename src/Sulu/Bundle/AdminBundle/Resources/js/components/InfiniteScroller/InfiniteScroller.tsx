import React from 'react';
import debounce from 'debounce';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import Loader from '../Loader';
import infiniteScrollerStyles from './infiniteScroller.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    currentPage: number | null | undefined,
    loading: boolean,
    onPageChange: (page: number) => void,
    totalPages: number | null | undefined,
};

const THRESHOLD = 100;

interface InfiniteScrollerSelf {
    bindScrollListener: () => void,
    elementRef: HTMLElement | null | undefined,
    getScrollContainer: (parentContainer?: any) => HTMLElement,
    isScrollable: (element?: any) => boolean,
    scrollContainer: HTMLElement,
    scrollListener: () => void,
    setRef: (ref?: HTMLElement | null | undefined) => void,
    unbindScrollListener: () => void,
}

export default extendable(function InfiniteScroller(
    {children, currentPage, loading, totalPages}: Props,
    self: InfiniteScrollerSelf
) {
    let indicator: ReactNode = null;
    if (loading) {
        indicator = <Loader />;
    } else if (currentPage === totalPages) {
        indicator = translate('sulu_admin.reached_end_of_list');
    }

    return (
        <section ref={self.setRef}>
            <div>
                {children}
            </div>
            <div className={infiniteScrollerStyles.indicator}>
                {indicator}
            </div>
        </section>
    );
}, {
    defaultProps: {
        loading: false,
    },
    setup(self) {
        self.setRef = (ref) => {
            self.elementRef = ref;
        };

        self.scrollListener = debounce(() => {
            const {elementRef} = self;
            if (!elementRef) {
                return;
            }

            const {currentPage, onPageChange} = self.props;
            const {bottom: scrollContainerOffsetBottom} = self.scrollContainer.getBoundingClientRect();
            const {bottom: elementOffsetBottom} = elementRef.getBoundingClientRect();

            if ((elementOffsetBottom - scrollContainerOffsetBottom) < THRESHOLD) {
                onPageChange(currentPage ? currentPage + 1 : 1);
                self.unbindScrollListener();
            }
        }, 200);
    },
    methods: {
        componentDidMount() {
            if (this.elementRef) {
                this.scrollContainer = this.getScrollContainer(this.elementRef.parentNode);
            }

            this.bindScrollListener();
        },

        componentDidUpdate() {
            this.bindScrollListener();
        },

        componentWillUnmount() {
            this.unbindScrollListener();
        },

        getScrollContainer(parentContainer?: any): HTMLElement {
            if (!parentContainer || parentContainer === window.document) {
                return window.document.body;
            }

            if (this.isScrollable(parentContainer)) {
                return parentContainer;
            }

            return this.getScrollContainer(parentContainer.parentNode);
        },

        // We have to check for the overflow property inside the styling to detect if the container is scrollable
        // otherwise (using scrollHeight) we would have issues with async content loads leading to wrong container
        // sizes.
        isScrollable(element?: any): boolean {
            const overflowY = window.getComputedStyle(element)['overflow-y' as 'overflowY'];

            return overflowY === 'auto' || overflowY === 'scroll';
        },

        bindScrollListener() {
            const {currentPage, totalPages} = this.props;

            if (!currentPage || !totalPages || currentPage >= totalPages) {
                return;
            }

            this.scrollContainer.addEventListener('resize', this.scrollListener, false);
            this.scrollContainer.addEventListener('scroll', this.scrollListener, false);
        },

        unbindScrollListener() {
            this.scrollContainer.removeEventListener('resize', this.scrollListener, false);
            this.scrollContainer.removeEventListener('scroll', this.scrollListener, false);
        },
    },
});
