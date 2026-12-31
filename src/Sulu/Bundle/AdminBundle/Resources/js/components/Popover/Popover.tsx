import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {Portal} from 'react-portal';
import Mousetrap from 'mousetrap';
import {extendable} from '../../compat/extendable';
import {afterElementsRendered} from '../../utils/DOM';
import Backdrop from '../Backdrop';
import PopoverPositioner from './PopoverPositioner';
import popoverStyles from './popover.scss';
import type {HorizontalAnchorMode} from './types';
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
    verticalOffset: number,
};

const CLOSE_KEY = 'esc';

export default extendable(function Popover(props: Props) {
    const {
        anchorElement,
        backdrop,
        centerChildElement,
        children,
        horizontalAnchorMode,
        horizontalOffset,
        open,
        verticalOffset,
    } = props;
    const propsRef = useRef(props);
    propsRef.current = props;

    const [size, setSize] = useState<{height?: number, width?: number}>({});
    const elementRef = useRef<any>(undefined);
    const mutationObserverRef = useRef<MutationObserver>(undefined);
    const mountedRef = useRef(false);

    const setPopoverSize = (width: number, height: number) => {
        setSize((size) => size.width === width && size.height === height ? size : {height, width});
    };

    const updateDimensions = () => {
        const element = elementRef.current;
        if (!element) {
            return;
        }

        const {clientHeight, clientWidth, offsetHeight, offsetWidth, scrollHeight, scrollWidth} = element;

        // calculating real size by considering borders, margins and paddings
        setPopoverSize(scrollWidth + offsetWidth - clientWidth, scrollHeight + offsetHeight - clientHeight);
    };

    if (!mutationObserverRef.current) {
        mutationObserverRef.current = new MutationObserver(() => {
            // The size of the popover has to be reset before updating the dimensions, because otherwise the old style
            // including width and height will still apply, and therefore the dimensions would not change
            flushSync(() => setPopoverSize(0, 0));
            updateDimensions();
        });
    }

    const close = useCallback(() => {
        const {open, onClose} = propsRef.current;

        if (open && onClose) {
            onClose();
        }
    }, []);

    useEffect(() => {
        window.addEventListener('blur', close);
        window.addEventListener('resize', close);

        return () => {
            window.removeEventListener('blur', close);
            window.removeEventListener('resize', close);
            mutationObserverRef.current?.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }

        Mousetrap.bind(CLOSE_KEY, close);

        return () => {
            Mousetrap.unbind(CLOSE_KEY);
        };
    }, [open]);

    const {
        top = 0,
        left = 0,
        width = 0,
        height = 0,
    } = anchorElement?.getBoundingClientRect() || {};

    const dimensions = PopoverPositioner.getCroppedDimensions(
        size.width as number,
        size.height as number,
        top,
        left,
        width,
        height,
        (horizontalAnchorMode === 'center' ? (width - (size.width as number)) / 2 : 0) + horizontalOffset,
        verticalOffset,
        centerChildElement ? centerChildElement.offsetTop : 0,
        !centerChildElement
    );

    useLayoutEffect(() => {
        if (!mountedRef.current) {
            mountedRef.current = true;

            return;
        }

        if (elementRef.current) {
            updateDimensions();

            afterElementsRendered(() => {
                elementRef.current.scrollTop = dimensions.scrollTop;
            });
        }
    });

    const setPopoverChildRef = useCallback((ref?: any) => {
        if (ref) {
            elementRef.current = ref;
            mutationObserverRef.current?.disconnect();
            mutationObserverRef.current?.observe(ref, {childList: true, subtree: true});
            setSize((size) => ({...size}));
        }

        propsRef.current.popoverChildRef?.(ref);
    }, []);

    if (!open || !anchorElement) {
        return null;
    }

    const styles = {
        ...PopoverPositioner.dimensionsToStyle(dimensions),
        position: 'fixed',
        pointerEvents: 'auto',
    };

    return (
        <Portal>
            {backdrop && <Backdrop onClick={close} visible={false} />}
            <div className={popoverStyles.container}>
                {children?.(
                    setPopoverChildRef,
                    styles,
                    dimensions.top > top ? 'bottom' : 'top',
                    dimensions.left === left ? 'left' : 'right'
                )}
            </div>
        </Portal>
    );
}, {
    defaultProps: {
        backdrop: true,
        horizontalAnchorMode: 'left',
        horizontalOffset: 0,
        open: false,
        verticalOffset: 0,
    },
});
