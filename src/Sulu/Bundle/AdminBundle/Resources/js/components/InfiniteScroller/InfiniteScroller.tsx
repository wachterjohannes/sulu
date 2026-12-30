import React, {ReactNode, ComponentRef} from 'react';
import debounce from 'debounce';
import {translate} from '../../utils/Translator';
import Loader from '../Loader';
import infiniteScrollerStyles from './infiniteScroller.scss';

type Props = {
    children: ReactNode,
    currentPage: number | null | undefined,
    loading: boolean,
    onPageChange: (page: number) => void,
    totalPages: number | null | undefined,
};

const THRESHOLD = 100;

export default class InfiniteScroller extends React.PureComponent<Props> {
    static defaultProps = {
        loading: false,
    };

    elementRef: HTMLElement | null | undefined;

    scrollContainer: any;

    componentDidMount() {
        if (this.elementRef) {
            this.scrollContainer = this.getScrollContainer(this.elementRef.parentNode);
        }

        this.bindScrollListener();
    }

    componentWillUnmount() {
        this.unbindScrollListener();
    }

    componentDidUpdate() {
        this.bindScrollListener();
    }

    getScrollContainer(parentContainer?: any) {
        if (!parentContainer || parentContainer === window.document) {
            return window.document.body;
        }

        if (this.isScrollable(parentContainer)) {
            return parentContainer;
        }

        return this.getScrollContainer(parentContainer.parentNode);
    }

    // We have to check for the overflow property inside the styling to detect if the container is scrollable
    // otherwise (using scrollHeight) we would have issues with async content loads leading to wrong container sizes.
    isScrollable(el?: any): boolean {
        const overflowY = window.getComputedStyle(el)['overflow-y'];

        return overflowY === 'auto' || overflowY === 'scroll';
    }

    setRef = (ref?: HTMLElement | null | undefined) => {
        this.elementRef = ref;
    };

    bindScrollListener() {
        const {
            currentPage,
            totalPages,
        } = this.props;

        if (!currentPage || !totalPages || currentPage >= totalPages) {
            return;
        }

        this.scrollContainer.addEventListener('resize', this.scrollListener, false);
        this.scrollContainer.addEventListener('scroll', this.scrollListener, false);
    }

    unbindScrollListener() {
        this.scrollContainer.removeEventListener('resize', this.scrollListener, false);
        this.scrollContainer.removeEventListener('scroll', this.scrollListener, false);
    }

    scrollListener = debounce(() => {
        const {elementRef} = this;
        if (!elementRef) {
            return;
        }

        const {
            onPageChange,
            currentPage,
        } = this.props;
        const {
            bottom: scrollContainerOffsetBottom,
        } = this.scrollContainer.getBoundingClientRect();
        const {
            bottom: elementOffsetBottom,
        } = elementRef.getBoundingClientRect();

        if ((elementOffsetBottom - scrollContainerOffsetBottom) < THRESHOLD) {
            const nextPage = currentPage ? currentPage + 1 : 1;

            onPageChange(nextPage);
            this.unbindScrollListener();
        }
    }, 200);

    render() {
        const {
            totalPages,
            currentPage,
            loading,
            children,
        } = this.props;
        let indicator = null;

        if (loading) {
            indicator = <Loader />;
        } else if (currentPage === totalPages) {
            indicator = translate('sulu_admin.reached_end_of_list');
        }

        return (
            <section ref={this.setRef}>
                <div>
                    {children}
                </div>
                <div className={infiniteScrollerStyles.indicator}>
                    {indicator}
                </div>
            </section>
        );
    }
}
