import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import classNames from 'classnames';
import {Icon} from 'sulu-admin-bundle/components';
import imageFocusPointCellStyles from './imageFocusPointCell.scss';
import type {ArrowDirection, Point} from './types';

const ICON_UP = 'su-angle-up';

type Props = {
    active: boolean,
    arrowDirection?: ArrowDirection,
    onClick?: (value: Point) => void,
    size: number,
    value: Point,
};

const getDirectionInDegrees = (direction: ArrowDirection) => {
    switch (direction) {
        case 'left':
            return -90;
        case 'top-left':
            return -45;
        case 'top':
            return 0;
        case 'top-right':
            return 45;
        case 'right':
            return 90;
        case 'bottom-right':
            return 125;
        case 'bottom':
            return 180;
        case 'bottom-left':
            return 225;
    }

    throw new Error(`Direction with the name "${direction}" is undefined.`);
};

interface ImageFocusPointCellSelf {
    handleClick: () => void,
}

export default extendable(function ImageFocusPointCell(props: Props, self: ImageFocusPointCellSelf) {
    const {
        size,
        active,
        arrowDirection,
    } = props;
    const buttonStyle = {
        width: `${size}%`,
        height: `${size}%`,
    };
    const focusPointClass = classNames(
        imageFocusPointCellStyles.imageFocusPointCell,
        {
            [imageFocusPointCellStyles.active]: active,
        }
    );
    const iconStyle = arrowDirection
        ? {transform: `rotate(${getDirectionInDegrees(arrowDirection)}deg)`}
        : {};

    return (
        <button
            className={focusPointClass}
            disabled={active}
            onClick={self.handleClick}
            style={buttonStyle}
            type="button"
        >
            {!!arrowDirection && !active &&
                <div style={iconStyle}>
                    <Icon name={ICON_UP} />
                </div>
            }
        </button>
    );
}, {
    defaultProps: {
        active: false,
    },
    setup(self) {
        self.handleClick = () => {
            const {
                value,
                onClick,
            } = self.props;

            if (onClick) {
                onClick(value);
            }
        };
    },
    statics: {
        getDirectionInDegrees,
    },
});
