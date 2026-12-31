import React from 'react';
import {extendable} from '../../compat/extendable';
import Checkbox from '../Checkbox';
import selectionHandleStyles from './selectionHandle.scss';

type Props= {
    checked: boolean,
    onChange: () => void,
};

export default extendable(function SelectionHandle(props: Props, self) {
    const {checked} = props;

    return (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div className={selectionHandleStyles.container} onClick={self.handleContainerClick}>
            <Checkbox checked={checked} onChange={self.handleChange} skin={checked ? 'light' : 'dark'} />
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = () => {
            const {onChange} = self.props;

            if (onChange) {
                onChange();
            }
        };

        self.handleContainerClick = (event: Event) => {
            event.stopPropagation();

            self.handleChange();
        };
    },
});
