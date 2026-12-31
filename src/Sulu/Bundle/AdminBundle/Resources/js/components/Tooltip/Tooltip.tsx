import React from 'react';
import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Popover from '../Popover';
import tooltipStyles from './tooltip.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    label: string,
};

interface TooltipSelf {
    handleEnter: () => void,
    handleLeave: () => void,
    props: Props,
    setTooltipRef: (ref?: any | null | undefined) => void,
    tooltipOpen: boolean,
    tooltipRef: any | null | undefined,
}

const Tooltip = extendable(function Tooltip({
    children,
    label,
}: Props, self: TooltipSelf) {
    return (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <span
            className={tooltipStyles.tooltipContainer}
            onBlur={self.handleLeave}
            onFocus={self.handleEnter}
            onMouseEnter={self.handleEnter}
            onMouseLeave={self.handleLeave}
            ref={self.setTooltipRef}
        >
            {
                self.tooltipRef
                    && <Popover
                        anchorElement={self.tooltipRef}
                        backdrop={false}
                        horizontalAnchorMode="center"
                        open={self.tooltipOpen}
                        verticalAnchorMode="top"
                        verticalOffset={10}
                    >
                        {
                            (setPopoverRef, styles, verticalPosition) => (
                                <span
                                    aria-hidden={true}
                                    className={classNames(tooltipStyles.tooltip, tooltipStyles[verticalPosition])}
                                    ref={setPopoverRef}
                                    style={styles}
                                >
                                    {label}
                                </span>
                            )
                        }
                    </Popover>
            }

            {children}
        </span>
    );
}, {
    setup(self) {
        self.tooltipOpen = false;

        self.setTooltipRef = action((ref?: any | null | undefined) => {
            self.tooltipRef = ref;
        });

        self.handleEnter = action(() => {
            self.tooltipOpen = true;
        });

        self.handleLeave = action(() => {
            self.tooltipOpen = false;
        });
    },
});

decorate(Tooltip, {
    tooltipOpen: observable,
    tooltipRef: observable,
});

export default Tooltip;
