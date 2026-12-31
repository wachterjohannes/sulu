import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import {afterElementsRendered} from '../../utils/DOM';
import {addEscapeHandler, removeEscapeHandler} from '../../utils/EscapeKey';
import Backdrop from '../Backdrop';
import Portal from '../Portal';
import PopoverPositioner from './PopoverPositioner';
import popoverStyles from './popover.scss';
import type {HorizontalAnchorMode, PopoverDimensions, VerticalAnchorMode} from './types';
import type {ReactNode} from 'react';

type Props = {
    /** This element will be used to position the popover */
    anchorElement: any,
    backdrop: boolean,
    centerChildElement?: any,
    children?: (
        setPopoverElementRef: (ref?: any) => void,
        style: Record<string, any>,
        verticalPosition: string,
        horizontalPosition: string,
    ) => ReactNode,
    horizontalAnchorMode?: HorizontalAnchorMode,
    horizontalOffset: number,
    onClose?: () => void,
    open: boolean,
    popoverChildRef?: (ref?: any | null | undefined) => void,
    verticalAnchorMode: VerticalAnchorMode,
    verticalOffset: number,
};

interface PopoverSelf {
    close: () => void,
    dimensions: PopoverDimensions,
    handleBackdropClick: () => void,
    mutationObserver: MutationObserver,
    popoverChildRef: any,
    popoverHeight: number,
    popoverWidth: number,
    props: Props,
    setPopoverChildRef: (ref?: any) => void,
    setPopoverSize: (width: number, height: number) => void,
    updateDimensions: () => void,
}

const Popover = extendable(function Popover({
    open,
    children,
    anchorElement,
    backdrop,
}: Props, self: PopoverSelf) {
    if (!open || !anchorElement) {
        return null;
    }

    const dimensions = self.dimensions;
    const styles = {
        ...PopoverPositioner.dimensionsToStyle(dimensions),
        position: 'fixed',
        pointerEvents: 'auto',
    };

    const verticalPosition = (dimensions.top > anchorElement.getBoundingClientRect().top) ? 'bottom' : 'top';
    const horizontalPosition = (dimensions.left === anchorElement.getBoundingClientRect().left) ? 'left' : 'right';

    return (
        <Fragment>
            <Portal>
                {backdrop && <Backdrop onClick={self.handleBackdropClick} visible={false} />}
                <div className={popoverStyles.container}>
                    {children &&
                        children(self.setPopoverChildRef, styles, verticalPosition, horizontalPosition)
                    }
                </div>
            </Portal>
        </Fragment>
    );
}, {
    defaultProps: {
        backdrop: true,
        horizontalAnchorMode: 'left',
        horizontalOffset: 0,
        open: false,
        verticalAnchorMode: 'bottom',
        verticalOffset: 0,
    },
    methods: {
        componentWillUnmount() {
            window.removeEventListener('blur', this.close);
            window.removeEventListener('resize', this.close);
            this.mutationObserver.disconnect();

            if (this.props.open) {
                removeEscapeHandler(this.close);
            }
        },

        componentDidUpdate(prevProps: Props) {
            if (this.popoverChildRef) {
                this.updateDimensions();

                afterElementsRendered(() => {
                    this.popoverChildRef.scrollTop = this.dimensions.scrollTop;
                });
            }

            if (prevProps.open !== this.props.open) {
                if (this.props.open) {
                    addEscapeHandler(this.close);
                } else {
                    removeEscapeHandler(this.close);
                }
            }
        },

        get dimensions(): PopoverDimensions {
            const {
                anchorElement,
                verticalAnchorMode,
                verticalOffset,
                horizontalAnchorMode,
                horizontalOffset,
                centerChildElement,
            } = this.props;
            const {
                top = 0,
                left = 0,
                width = 0,
                height = 0,
            } = anchorElement.getBoundingClientRect();
            const centerChildOffsetTop = (centerChildElement) ? centerChildElement.offsetTop : 0;
            const alignOnVerticalAnchorEdges = !centerChildElement;

            const horizontalOffsetValue = horizontalAnchorMode === 'center' ? (width - this.popoverWidth) / 2 : 0;

            return PopoverPositioner.getCroppedDimensions(
                this.popoverWidth,
                this.popoverHeight,
                top,
                left,
                width,
                height,
                horizontalOffsetValue + horizontalOffset,
                verticalOffset,
                centerChildOffsetTop,
                alignOnVerticalAnchorEdges,
                verticalAnchorMode
            );
        },

        setPopoverSize(width: number, height: number) {
            this.popoverWidth = width;
            this.popoverHeight = height;
        },
    },
    setup(self) {
        self.close = () => {
            const {open, onClose} = self.props;

            if (open && onClose) {
                onClose();
            }
        };

        self.updateDimensions = () => {
            if (!self.popoverChildRef) {
                return;
            }

            const {
                clientHeight,
                clientWidth,
                offsetHeight,
                offsetWidth,
                scrollHeight,
                scrollWidth,
            } = self.popoverChildRef;

            // calculating real size by considering borders, margins and paddings
            self.setPopoverSize(
                scrollWidth + offsetWidth - clientWidth,
                scrollHeight + offsetHeight - clientHeight
            );
        };
        self.handleBackdropClick = self.close;

        self.setPopoverChildRef = action((ref?: any) => {
            if (ref) {
                self.popoverChildRef = ref;
                self.mutationObserver.disconnect();
                self.mutationObserver.observe(self.popoverChildRef, {childList: true, subtree: true});
            }

            const {popoverChildRef} = self.props;
            if (popoverChildRef) {
                popoverChildRef(ref);
            }
        });

        window.addEventListener('blur', self.close);
        window.addEventListener('resize', self.close);
        self.mutationObserver = new MutationObserver(() => {
            // The size of the popover has to be reset before updating the dimensions, because otherwise the old style
            // including width and height will still apply, and therefore the dimensions would not change
            self.setPopoverSize(0, 0);
            self.updateDimensions();
        });

        if (self.props.open) {
            addEscapeHandler(self.close);
        }
    },
});

decorate(Popover, {
    popoverChildRef: observable,
    popoverWidth: observable,
    popoverHeight: observable,
    dimensions: computed,
    setPopoverSize: action,
});

export default Popover;
