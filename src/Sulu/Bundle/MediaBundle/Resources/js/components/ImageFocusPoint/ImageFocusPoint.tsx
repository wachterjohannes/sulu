import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Loader} from 'sulu-admin-bundle/components';
import ImageFocusPointCell from './ImageFocusPointCell';
import imageFocusPointStyles from './imageFocusPoint.scss';
import type {ReactNode} from 'react';
import type {Point} from './types';

const FOCUS_POINT_MATRIX_SIZE = 3;

type Props = {
    image: string,
    onChange: (value: Point) => void,
    value: Point,
};

interface ImageFocusPointSelf {
    imageRef: HTMLImageElement | null | undefined,
    imageDimension: DOMRect | undefined,
    createFocusPoints(selectedPoint: Point): Array<ReactNode>,
    createFocusPoint(selectedPoint: Point, column: number, row: number): ReactNode,
    isLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isRightOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isAboveOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isAboveLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isAboveRightOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isBeneathOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isBeneathRightOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    isBeneathLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number): boolean,
    handleFocusPointClick: (selectedPoint: Point) => void,
    setImageRef: (ref?: HTMLImageElement | null | undefined) => void,
    handleImageLoad: () => void,
    updateImageDimension: () => void,
}

const ImageFocusPoint = extendable(function ImageFocusPoint(props: Props, self: ImageFocusPointSelf) {
    const {
        image,
        value,
    } = props;

    return (
        <div className={imageFocusPointStyles.imageFocusPoint}>
            {self.imageDimension
                ? <div
                    className={imageFocusPointStyles.focusPoints}
                    style={{height: self.imageDimension.height, width: self.imageDimension.width}}
                >
                    {self.createFocusPoints(value)}
                </div>
                : <Loader />
            }
            <img
                className={imageFocusPointStyles.image}
                onLoad={self.handleImageLoad}
                ref={self.setImageRef}
                src={image}
            />
        </div>
    );
}, {
    setup(self) {
        self.handleFocusPointClick = (selectedPoint: Point) => {
            self.props.onChange(selectedPoint);
        };

        self.setImageRef = (ref?: HTMLImageElement | null | undefined) => {
            self.imageRef = ref;
        };

        self.handleImageLoad = () => {
            self.updateImageDimension();
        };

        self.updateImageDimension = action(() => {
            if (self.imageRef) {
                self.imageDimension = self.imageRef.getBoundingClientRect();
            }
        });
    },
    methods: {
        componentDidMount() {
            window.addEventListener('resize', this.updateImageDimension);
        },

        componentWillUnmount() {
            window.removeEventListener('resize', this.updateImageDimension);
        },

        createFocusPoints(selectedPoint: Point) {
            const points: Array<ReactNode> = [];

            for (let row = 0; row < FOCUS_POINT_MATRIX_SIZE; row++) {
                for (let column = 0; column < FOCUS_POINT_MATRIX_SIZE; column++) {
                    points.push(this.createFocusPoint(selectedPoint, column, row));
                }
            }

            return points;
        },

        createFocusPoint(selectedPoint: Point, column: number, row: number) {
            const key = `${column}-${row}`;
            const props = {
                size: 100 / FOCUS_POINT_MATRIX_SIZE,
                value: {x: column, y: row},
                onClick: this.handleFocusPointClick,
            };

            if (selectedPoint.x === column && selectedPoint.y === row) {
                return (<ImageFocusPointCell key={key} {...props} active={true} />);
            }

            if (this.isLeftOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="left" />);
            }

            if (this.isRightOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="right" />);
            }

            if (this.isAboveOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="top" />);
            }

            if (this.isBeneathOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="bottom" />);
            }

            if (this.isAboveRightOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="top-right" />);
            }

            if (this.isAboveLeftOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="top-left" />);
            }

            if (this.isBeneathRightOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="bottom-right" />);
            }

            if (this.isBeneathLeftOfSelectedPoint(selectedPoint, row, column)) {
                return (<ImageFocusPointCell key={key} {...props} arrowDirection="bottom-left" />);
            }

            return <ImageFocusPointCell key={key} {...props} />;
        },

        isLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x - 1 === column && selectedPoint.y === row;
        },

        isRightOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x + 1 === column && selectedPoint.y === row;
        },

        isAboveOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x === column && selectedPoint.y - 1 === row;
        },

        isAboveLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x - 1 === column && selectedPoint.y - 1 === row;
        },

        isAboveRightOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x + 1 === column && selectedPoint.y - 1 === row;
        },

        isBeneathOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x === column && selectedPoint.y + 1 === row;
        },

        isBeneathRightOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x + 1 === column && selectedPoint.y + 1 === row;
        },

        isBeneathLeftOfSelectedPoint(selectedPoint: Point, row: number, column: number) {
            return selectedPoint.x - 1 === column && selectedPoint.y + 1 === row;
        },
    },
});

decorate(ImageFocusPoint, {
    imageDimension: observable,
});

export default ImageFocusPoint;
