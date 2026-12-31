import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Button from '../Button';
import DropdownButton from '../DropdownButton';
import buttonGroupStyles from './buttonGroup.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
};

export default extendable(function ButtonGroup(props: Props, self) {
    return (
        <div className={buttonGroupStyles.buttonGroup}>
            {self.cloneChildren()}
        </div>
    );
}, {
    setup(self) {
        self.cloneChildren = () => {
            const {children} = self.props;

            return React.Children.map(children, (child) => {
                if (!child) {
                    return null;
                }

                const buttonClass = classNames(
                    buttonGroupStyles.button,
                    child.props.className
                );

                return React.cloneElement(
                    child,
                    {
                        className: buttonClass,
                        skin: 'icon',
                    }
                );
            });
        };
    },
});
