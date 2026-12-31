import {action, decorate, observable} from 'mobx';
import React from 'react';
import {extendable} from '../../compat/extendable';
import {buildHocDisplayName} from '../../utils/react';
import {afterElementsRendered} from '../../utils/DOM';
import styles from './withContainerSize.scss';
import type {ComponentType} from 'react';
import type {WithContainerSizeElement} from './types';

interface WithContainerSizeSelf {
    component?: WithContainerSizeElement | null,
    container?: HTMLDivElement,
    containerHeight: number,
    containerWidth: number,
    handleWindowResize: () => void,
    props: Record<string, any>,
    readContainerDimensions: (container?: HTMLDivElement | null | undefined) => void,
    setComponent: (component: WithContainerSizeElement | null) => void,
}

export default function withContainerSize(Component: ComponentType<any>, containerClass: string = styles.container) {
    const WithContainerSizeComponent = extendable(function WithContainerSizeComponent(
        props: Record<string, any>,
        self: WithContainerSizeSelf
    ) {
        return (
            <div className={containerClass} ref={self.readContainerDimensions}>
                <Component
                    {...props}
                    containerHeight={self.containerHeight}
                    containerWidth={self.containerWidth}
                    ref={self.setComponent}
                />
            </div>
        );
    }, {
        methods: {
            componentDidMount() {
                window.addEventListener('resize', this.handleWindowResize);

                // function components without a ref have no instance
                if (typeof this.component?.containerDidMount === 'function') {
                    afterElementsRendered(this.component.containerDidMount);
                }
            },

            componentWillUnmount() {
                window.removeEventListener('resize', this.handleWindowResize);
            },
        },
        setup(self) {
            self.containerWidth = 0;
            self.containerHeight = 0;

            self.readContainerDimensions = (container?: HTMLDivElement | null | undefined) => {
                afterElementsRendered(action(() => {
                    if (!container) {
                        return;
                    }

                    self.container = container;
                    self.containerWidth = container.clientWidth;
                    self.containerHeight = container.clientHeight;
                }));
            };

            self.setComponent = (component: WithContainerSizeElement | null) => {
                self.component = component;
            };

            self.handleWindowResize = () => self.readContainerDimensions(self.container);
        },
    });

    decorate(WithContainerSizeComponent, {
        containerHeight: observable,
        containerWidth: observable,
    });

    WithContainerSizeComponent.displayName = buildHocDisplayName('withContainerSize', Component);

    return WithContainerSizeComponent;
}
