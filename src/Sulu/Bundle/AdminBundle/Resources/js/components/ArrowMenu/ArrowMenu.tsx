import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Popover from '../Popover';
import SingleItemSection from './SingleItemSection';
import Section from './Section';
import Item from './Item';
import Action from './Action';
import arrowMenuStyles from './arrowMenu.scss';
import type {HorizontalAnchorMode} from '../Popover/types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    anchorElement: ReactElement<any>,
    backdrop: boolean,
    children: ReactNode,
    horizontalAnchorMode: HorizontalAnchorMode,
    onClose?: () => void,
    open: boolean,
    refProp: string,
    skin: 'light' | 'dark',
};

const VERTICAL_OFFSET = 20;

const ArrowMenu = extendable(function ArrowMenu(props: Props, self) {
    const {
        anchorElement,
        backdrop,
        horizontalAnchorMode,
        open,
        onClose,
    } = props;

    const clonedAnchorElement = self.cloneAnchorElement(anchorElement);

    return (
        <Fragment>
            {clonedAnchorElement}
            <Popover
                anchorElement={self.displayValueRef}
                backdrop={backdrop}
                horizontalAnchorMode={horizontalAnchorMode}
                onClose={onClose}
                open={open}
                verticalOffset={VERTICAL_OFFSET}
            >
                {
                    (setPopoverElementRef, popoverStyle, verticalPosition, horizontalPosition) => {
                        const arrowVerticalPosition = verticalPosition === 'top' ? 'bottom' : 'top';

                        return self.renderMenu(
                            setPopoverElementRef,
                            popoverStyle,
                            arrowVerticalPosition,
                            horizontalPosition
                        );
                    }
                }
            </Popover>
        </Fragment>
    );
}, {
    defaultProps: {
        backdrop: true,
        horizontalAnchorMode: 'left',
        refProp: 'ref',
        skin: 'light',
    },
    setup(self) {
        self.setDisplayValueRef = action((ref?: any | null | undefined) => {
            self.displayValueRef = ref;
        });

        self.cloneAnchorElement = (anchorElement: ReactElement<any>) => {
            return React.cloneElement(
                anchorElement,
                {
                    [self.props.refProp]: self.setDisplayValueRef,
                }
            );
        };
    },
    methods: {
        cloneChildren(children: ReactNode) {
            return React.Children.map(children as Array<ReactElement<any>>, (child) => {
                if (!child) {
                    return null;
                }

                if (child.type === Section) {
                    return React.cloneElement(child, {
                        children: this.cloneSection(child),
                    });
                } else {
                    return child;
                }
            });
        },

        cloneSection(section: ReactElement<ComponentProps<typeof Section>>) {
            if (!section) {
                return null;
            }

            if (section.props.children) {
                return React.Children.map(section.props.children as Array<ReactElement<any>>, (child) => {
                    if (!child) {
                        return null;
                    }

                    if (child.type === Action) {
                        return this.cloneAction(child);
                    }
                    return child;
                });
            }
            return section;
        },

        cloneAction(originalAction: ReactElement<ComponentProps<typeof Action>>) {
            const {onClose} = this.props;
            return React.cloneElement(originalAction, {
                onAfterAction: onClose,
            });
        },

        renderMenu(
            setPopoverElementRef: (ref?: any) => void,
            popoverStyle: Record<string, any>,
            arrowVerticalPosition: string = 'top',
            arrowHorizontalPosition: string = 'left'
        ) {
            const {
                children,
                horizontalAnchorMode,
                skin,
            } = this.props;

            const clonedChildren = this.cloneChildren(children);

            const centered = horizontalAnchorMode === 'center';

            const arrowClass = classNames(
                arrowMenuStyles.arrow,
                {
                    [arrowMenuStyles.top]: arrowVerticalPosition === 'top',
                    [arrowMenuStyles.bottom]: arrowVerticalPosition === 'bottom',
                    [arrowMenuStyles.center]: centered,
                    [arrowMenuStyles.left]: !centered && arrowHorizontalPosition === 'left',
                    [arrowMenuStyles.right]: !centered && arrowHorizontalPosition === 'right',
                    [arrowMenuStyles.dark]: skin === 'dark',
                }
            );

            const menuClass = classNames(
                arrowMenuStyles.arrowMenu,
                {
                    [arrowMenuStyles.dark]: skin === 'dark',
                }
            );

            return (
                <div className={arrowMenuStyles.arrowMenuContainer} ref={setPopoverElementRef} style={popoverStyle}>
                    <div className={arrowClass} />
                    <div className={menuClass}>
                        {clonedChildren}
                    </div>
                </div>
            );
        },
    },
    statics: {
        Section,
        SingleItemSection,
        Item,
        Action,
    },
});

decorate(ArrowMenu, {
    displayValueRef: observable,
});

export default ArrowMenu;
