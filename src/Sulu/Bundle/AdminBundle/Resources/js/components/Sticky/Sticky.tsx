import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import stickyStyles from './sticky.scss';
import type {ReactNode} from 'react';

type Props = {
    children: (
        isSticky: boolean,
    ) => ReactNode,
    top: number,
};

interface StickySelf {
    intersectionObserver: IntersectionObserver | null | undefined,
    isSticky: boolean,
    props: Props,
    setStickySentinelRef: (ref?: any) => void,
    stickySentinelRef: any,
}

const Sticky = extendable(function Sticky({
    children,
    top,
}: Props, self: StickySelf) {
    return (
        <>
            <div
                className={stickyStyles.stickySentinel}
                ref={self.setStickySentinelRef}
                style={{top: (0 - top - 1)}}
            />

            <div className={stickyStyles.sticky} style={{top}}>
                {children(self.isSticky)}
            </div>
        </>
    );
}, {
    defaultProps: {
        top: 0,
    },
    methods: {
        componentWillUnmount() {
            if (this.intersectionObserver) {
                this.intersectionObserver.disconnect();
            }
        },
    },
    setup(self) {
        self.isSticky = false;

        self.setStickySentinelRef = (ref?: any) => {
            self.stickySentinelRef = ref;

            if (!self.stickySentinelRef || !self.intersectionObserver) {
                return;
            }

            self.intersectionObserver.observe(self.stickySentinelRef);
        };

        if (typeof IntersectionObserver !== 'undefined') {
            self.intersectionObserver = new IntersectionObserver((records) => {
                for (const record of records) {
                    action(() => {
                        self.isSticky = !record.isIntersecting;
                    })();
                }
            }, {});
        }
    },
});

decorate(Sticky, {
    isSticky: observable,
    stickySentinelRef: observable,
});

export default Sticky;
