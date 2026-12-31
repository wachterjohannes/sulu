import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input} from 'sulu-admin-bundle/components';

type Props = {
    index: number,
    onBlur?: () => void,
    onChange: (value: string | null | undefined, index: number) => void,
    value: string | null | undefined,
};

interface EditableCustomUrlPartSelf {
    handleChange: (value?: string | null | undefined) => void,
}

export default extendable(function EditableCustomUrlPart(props: Props, self: EditableCustomUrlPartSelf) {
    const {onBlur, value} = props;

    return <Input onBlur={onBlur} onChange={self.handleChange} value={value} />;
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            const {index, onChange} = self.props;

            onChange(value, index);
        };
    },
});
