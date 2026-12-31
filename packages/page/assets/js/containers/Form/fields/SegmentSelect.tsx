import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import SegmentSelectContainer from '../../SegmentSelect';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Value} from '../../SegmentSelect/types';

type Self = {
    handleChange: (value: Value) => void,
};

export default extendable(function SegmentSelect({disabled, formInspector, value}: FieldTypeProps<Value>, self: Self) {
    return (
        <SegmentSelectContainer
            disabled={disabled}
            onChange={self.handleChange}
            value={value}
            webspace={formInspector.metadataOptions?.webspace}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };
    },
});
