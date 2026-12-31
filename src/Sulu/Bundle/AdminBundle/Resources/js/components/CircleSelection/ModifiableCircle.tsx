import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import modifiableCircleStyles from './modifiableCircle.scss';
import type {CircleChange} from './types';

type Props = {
    disabled: boolean,
    label: string | undefined,
    left: number,
    onChange?: (value: CircleChange) => void,
    onDoubleClick?: () => void,
    onFinish?: () => void,
    radius: number,
    resizable: boolean,
    skin: 'filled' | 'outlined',
    top: number,
};

const ModifiableCircle = extendable(function ModifiableCircle(props: Props, self) {
    const {disabled, resizable, label, radius, left, skin, top} = props;
    const width = !resizable && radius === 0 ? 30 : radius * 2;
    const labelSize = radius === 0 ? 14 : Math.sqrt(radius) * 5;

    const circleClass = classNames(
        modifiableCircleStyles.circle,
        {
            [modifiableCircleStyles.disabled]: disabled,
            [modifiableCircleStyles.filled]: skin === 'filled',
        }
    );

    return (
        <div
            className={circleClass}
            onDoubleClick={!disabled ? self.handleDoubleClick : undefined}
            onMouseDown={!disabled ? self.handleMoveMouseDown : undefined}
            ref={self.setCircleRef}
            role="button"
            style={{
                left: left + 'px',
                top: top + 'px',
                width: width + 'px',
                height: width + 'px',
            }}
        >
            {!!label &&
                <div
                    className={modifiableCircleStyles.label}
                    style={{fontSize: `${labelSize}px`}}
                >
                    {label}
                </div>
            }
            {!!resizable && !disabled &&
                <div
                    className={modifiableCircleStyles.resizeHandle}
                    onMouseDown={self.handleResizeMouseDown}
                    role="slider"
                    style={{
                        transformOrigin: `calc(50% + ${radius * -1}px) 50%`,
                        transform: `translate(calc(-50% + ${radius}px), -50%) rotate(${self.resizeAngle}deg)`,
                    }}
                />
            }
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
        left: 0,
        radius: 0,
        resizable: true,
        skin: 'outlined',
        top: 0,
    },
    setup(self) {
        self.moveMode = false;
        self.resizeMode = false;
        self.resizeAngle = 0;
        self.clickAnchor = {pageY: 0, pageX: 0};

        self.setCircleRef = (ref?: HTMLDivElement | null | undefined) => {
            self.circleRef = ref;
        };

        self.handleMoveMouseDown = action((event: MouseEvent) => {
            event.stopPropagation();
            self.setClickAnchor(event);
            self.moveMode = true;
        });

        self.handleResizeMouseDown = action((event: MouseEvent) => {
            event.stopPropagation();
            self.setClickAnchor(event);
            self.resizeMode = true;
        });

        self.handleMouseUp = action(() => {
            const {onFinish} = self.props;

            if (self.moveMode || self.resizeMode) {
                self.moveMode = false;
                self.resizeMode = false;

                if (onFinish) {
                    onFinish();
                }
            }
        });

        self.handleMouseMove = action((event: MouseEvent) => {
            const {onChange, radius: oldRadius} = self.props;
            let left = 0, top = 0, radius = 0;

            if (self.moveMode) {
                left = event.pageX - self.clickAnchor.pageX;
                top = event.pageY - self.clickAnchor.pageY;

                self.setClickAnchor(event);
            }

            if (self.resizeMode) {
                if (self.circleRef) {
                    const rect = self.circleRef.getBoundingClientRect();

                    const circleX = rect.left + rect.width / 2;
                    const circleY = rect.top + rect.height / 2;
                    const {clientX: mouseX, clientY: mouseY} = event;

                    const deltaX = mouseX - circleX;
                    const deltaY = mouseY - circleY;

                    self.resizeAngle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;

                    const newRadius = Math.sqrt(deltaX ** 2 + deltaY ** 2);
                    radius = newRadius - oldRadius;
                }
            }

            if (self.moveMode || self.resizeMode) {
                if (onChange) {
                    onChange({
                        left,
                        top,
                        radius,
                    });
                }
            }
        });

        self.handleDoubleClick = self.props.onDoubleClick;
    },
    methods: {
        componentDidMount() {
            window.addEventListener('mouseup', this.handleMouseUp);
            window.addEventListener('mousemove', this.handleMouseMove);
        },

        componentWillUnmount() {
            window.removeEventListener('mouseup', this.handleMouseUp);
            window.removeEventListener('mousemove', this.handleMouseMove);
        },

        setClickAnchor(event: MouseEvent) {
            this.clickAnchor.pageY = event.pageY;
            this.clickAnchor.pageX = event.pageX;
        },
    },
});

decorate(ModifiableCircle, {
    moveMode: observable,
    resizeMode: observable,
    resizeAngle: observable,
    clickAnchor: observable,
    setClickAnchor: action,
});

export default ModifiableCircle;
