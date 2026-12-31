import React from 'react';
import {extendable} from '../../compat/extendable';
import createMasonry from './createMasonry';
import masonryStyles from './masonry.scss';
import type {ReactElement, ReactNode} from 'react';
import type {Masonry as MasonryLayout} from './createMasonry';

const GUTTER = 30;
const TRANSITION_DURATION = 250;

type Props = {
    children?: ReactNode,
};

/** Waits for the images which are not loaded yet, broken images count as loaded. */
const waitForImages = (elements: Array<HTMLElement>, callback: () => void) => {
    const images = elements.flatMap((element) => Array.from(element.querySelectorAll('img')));

    setTimeout(() => {
        Promise.all(images.filter((image) => !image.complete || !image.naturalWidth).map((image) => {
            return new Promise((resolve) => {
                // the events of the image itself could have been fired before
                const proxyImage = new Image();
                [image, proxyImage].forEach((image) => {
                    image.addEventListener('load', resolve, {once: true});
                    image.addEventListener('error', resolve, {once: true});
                });
                proxyImage.src = image.src;
            });
        })).then(() => setTimeout(callback));
    });
};

interface MasonrySelf {
    cloneItems: (originalItems?: ReactNode | null | undefined) => ReactNode,
    destroyMasonry: () => void,
    getChildNodes: () => Array<HTMLElement>,
    handleChildrenUpdates: () => void,
    handleImagesLoading: () => void,
    initMasonryLayout: () => void,
    layoutedChildNodes: Array<HTMLElement>,
    masonry: MasonryLayout | null | undefined,
    masonryRef: HTMLUListElement | null | undefined,
    setMasonryRef: (ref?: HTMLUListElement | null | undefined) => void,
}

export default extendable(function Masonry({children}: Props, self: MasonrySelf) {
    return (
        <ul className={masonryStyles.masonry} ref={self.setMasonryRef}>
            {self.cloneItems(children)}
        </ul>
    );
}, {
    setup(self) {
        self.setMasonryRef = (ref) => {
            self.masonryRef = ref;
        };
    },
    methods: {
        componentDidMount() {
            this.initMasonryLayout();
            this.handleImagesLoading();
        },

        componentWillUnmount() {
            this.layoutedChildNodes = [];

            this.destroyMasonry();
        },

        componentDidUpdate() {
            this.handleChildrenUpdates();
            this.handleImagesLoading();
        },

        getChildNodes(): Array<HTMLElement> {
            return this.masonryRef ? Array.from(this.masonryRef.children) as Array<HTMLElement> : [];
        },

        initMasonryLayout() {
            if (this.masonryRef) {
                this.masonry = createMasonry(this.masonryRef, GUTTER, TRANSITION_DURATION);
            }

            this.layoutedChildNodes = this.getChildNodes();
        },

        destroyMasonry() {
            if (this.masonry) {
                this.masonry.destroy();
                this.masonry = null;
            }
        },

        cloneItems(originalItems?: ReactNode | null | undefined) {
            return React.Children.map(originalItems as Array<ReactElement>, (item) => (
                <li style={{marginBottom: GUTTER}}>
                    {React.cloneElement(item, {key: item.key})}
                </li>
            ));
        },

        handleChildrenUpdates() {
            const {layoutedChildNodes, masonry} = this;
            const childNodes = this.getChildNodes();
            const isNew = (childNode: HTMLElement) => !layoutedChildNodes.includes(childNode);

            const firstKnownIndex = childNodes.findIndex((childNode) => !isNew(childNode));
            const prependedCount = firstKnownIndex === -1 ? childNodes.length : firstKnownIndex;
            const prependedChildNodes = childNodes.slice(0, prependedCount);
            const appendedChildNodes = childNodes.slice(prependedCount).filter(isNew);

            if (appendedChildNodes.length > 0) {
                masonry?.appended(appendedChildNodes);
            }

            if (prependedChildNodes.length > 0) {
                masonry?.prepended(prependedChildNodes);
            }

            this.layoutedChildNodes = childNodes;

            if (appendedChildNodes.length > 0 || prependedChildNodes.length > 0) {
                masonry?.reloadItems();
            }

            masonry?.layout();
        },

        handleImagesLoading() {
            waitForImages(this.layoutedChildNodes, () => this.masonry?.layout());
        },
    },
});
