import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import modifiableRectangleStyles from './modifiableRectangle.scss';
import type {RectangleChange} from './types';

type Props = {
    backdropSize: number,
    disabled?: boolean,
    height: number,
    label?: string,
    left: number,
    minSizeReached?: boolean,
    onChange?: (r: RectangleChange) => void,
    onDoubleClick?: () => void,
    onFinish?: () => void,
    top: number,
    width: number,
};

interface ModifiableRectangleSelf {
    clickAnchor: {pageX: number, pageY: number},
    handleDoubleClick: (() => void) | undefined,
    handleMouseMove: (event: MouseEvent) => void,
    handleMouseUp: () => void,
    handleMoveMouseDown: (event: React.MouseEvent) => void,
    handleResizeMouseDown: (event: React.MouseEvent) => void,
    moveMode: boolean,
    props: Props,
    resizeMode: boolean,
    setClickAnchor: (event: MouseEvent | React.MouseEvent) => void,
}

const ModifiableRectangle = extendable(function ModifiableRectangle(
    {backdropSize, disabled, height, label, left, minSizeReached, top, width}: Props,
    self: ModifiableRectangleSelf
) {
    const rectangleClass = classNames(
        modifiableRectangleStyles.rectangle,
        {
            [modifiableRectangleStyles.disabled]: disabled,
            [modifiableRectangleStyles.hasBackdrop]: !!backdropSize,
        }
    );

    return (
        <Fragment>
            <div
                className={rectangleClass}
                onDoubleClick={!disabled && self.handleDoubleClick || undefined}
                onMouseDown={!disabled && self.handleMoveMouseDown || undefined}
                role="button"
                style={{
                    left: left + 'px',
                    top: top + 'px',
                    width: width + 'px',
                    height: height + 'px',
                }}
            >
                {!!backdropSize &&
                    <div
                        className={modifiableRectangleStyles.backdrop}
                        style={{outlineWidth: backdropSize + 'px'}}
                    />
                }
                {!!label &&
                    <div
                        className={modifiableRectangleStyles.label}
                        style={{fontSize: `${Math.sqrt(height / 2) * 5}px`}}
                    >
                        {label}
                    </div>
                }
                {!disabled &&
                    <div
                        className={modifiableRectangleStyles.resizeHandle}
                        onMouseDown={self.handleResizeMouseDown}
                        role="slider"
                    />
                }
            </div>
            {minSizeReached &&
                <div
                    className={modifiableRectangleStyles.minSizeNotification}
                    style={{
                        left: left + 'px',
                        top: top + height + 'px',
                        width: width + 'px',
                    }}
                >
                    {translate('sulu_media.min_size_notification')}
                </div>
            }
        </Fragment>
    );
}, {
    defaultProps: {
        backdropSize: 0,
        left: 0,
        top: 0,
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

        setClickAnchor(event: MouseEvent | React.MouseEvent) {
            this.clickAnchor.pageY = event.pageY;
            this.clickAnchor.pageX = event.pageX;
        },
    },
    setup(self) {
        self.moveMode = false;
        self.resizeMode = false;

        self.clickAnchor = {pageY: 0, pageX: 0};

        self.handleMoveMouseDown = action((event: React.MouseEvent) => {
            event.stopPropagation();
            self.setClickAnchor(event);
            self.moveMode = true;
        });

        self.handleResizeMouseDown = action((event: React.MouseEvent) => {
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
            const {onChange} = self.props;
            let top = 0, left = 0, width = 0, height = 0;

            if (self.moveMode) {
                top = event.pageY - self.clickAnchor.pageY;
                left = event.pageX - self.clickAnchor.pageX;
            }

            if (self.resizeMode) {
                height = event.pageY - self.clickAnchor.pageY;
                width = event.pageX - self.clickAnchor.pageX;
            }

            if (self.moveMode || self.resizeMode) {
                self.setClickAnchor(event);

                if (onChange) {
                    onChange({top, left, width, height});
                }
            }
        });
        self.handleDoubleClick = self.props.onDoubleClick;
    },
});

decorate(ModifiableRectangle, {
    moveMode: observable,
    resizeMode: observable,
    clickAnchor: observable,
    setClickAnchor: action,
});

export default ModifiableRectangle;
