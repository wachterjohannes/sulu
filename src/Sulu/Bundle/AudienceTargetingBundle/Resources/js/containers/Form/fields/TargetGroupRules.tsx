import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import TargetGroupRulesComponent from '../../../containers/TargetGroupRules';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Rule} from '../../../containers/TargetGroupRules/types';

type Self = {
    handleChange: (value: Array<Rule>) => void,
};

export default extendable(function TargetGroupRules({value}: FieldTypeProps<Array<Rule>>, self: Self) {
    return <TargetGroupRulesComponent onChange={self.handleChange} value={value || []} />;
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
