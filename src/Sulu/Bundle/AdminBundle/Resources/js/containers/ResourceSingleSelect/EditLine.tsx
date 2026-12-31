import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Button from '../../components/Button';
import Input from '../../components/Input';
import editLineStyles from './editLine.scss';

type Props<T> = {
    id: T,
    inputRef?: (ref?: HTMLInputElement | null | undefined) => void,
    onChange: (id: T, value?: string | null | undefined) => void,
    onRemove: (id: T) => void,
    value: string,
};

interface EditLineSelf {
    handleChange: (value?: string | null | undefined) => void,
    handleRemove: () => void,
}

export default extendableGeneric(function EditLine<T>(props: Props<T>, ...[self]: Array<EditLineSelf>) {
    const {inputRef, value} = props;

    return (
        <div className={editLineStyles.editLine}>
            <Input inputRef={inputRef} onChange={self.handleChange} value={value} />
            <Button className={editLineStyles.icon} icon="su-trash-alt" onClick={self.handleRemove} skin="icon" />
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            const {id, onChange} = self.props;

            onChange(id, value);
        };

        self.handleRemove = () => {
            const {id, onRemove} = self.props;
            onRemove(id);
        };
    },
});
