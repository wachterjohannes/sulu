import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Row from './Row';
import Item from './Item';
import matrixStyles from './matrix.scss';
import type {MatrixRowValue, MatrixValues} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
    disabled: boolean,
    onChange: (value: MatrixValues) => void,
    values: MatrixValues,
};

interface MatrixSelf {
    cloneRows: (originalRows: ReactNode) => ReactNode,
    handleChange: (rowName: string, rowValues: MatrixRowValue) => void,
}

export default extendable(function Matrix({children, className, disabled}: Props, self: MatrixSelf) {
    const matrixClass = classNames(
        matrixStyles.matrix,
        className,
        {
            [matrixStyles.disabled]: disabled,
        }
    );

    return (
        <table className={matrixClass}>
            <tbody>
                {self.cloneRows(children)}
            </tbody>
        </table>
    );
}, {
    defaultProps: {
        disabled: false,
        values: {},
    },
    setup(self) {
        self.handleChange = (rowName, rowValues) => {
            const {onChange, values} = self.props;

            onChange({...values, [rowName]: rowValues});
        };
    },
    methods: {
        cloneRows(originalRows: ReactNode) {
            const {disabled, values} = this.props;

            return React.Children.map(originalRows as ReactElement<ComponentProps<typeof Row>>[], (row, index) => (
                React.cloneElement(row, {
                    disabled,
                    key: `matrix-row-${index}`,
                    onChange: this.handleChange,
                    values: values.hasOwnProperty(row.props.name) ? values[row.props.name] : {},
                })
            ));
        },
    },
    statics: {Item, Row},
});
