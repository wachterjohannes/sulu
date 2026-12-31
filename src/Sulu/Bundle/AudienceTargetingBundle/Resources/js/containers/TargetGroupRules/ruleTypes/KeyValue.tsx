import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input} from 'sulu-admin-bundle/components';
import keyValueStyles from './keyValue.scss';
import type {RuleTypeProps} from '../types';

type Self = {
    handleParameterChange: (parameter?: string | null | undefined) => void,
    handleValueChange: (value?: string | null | undefined) => void,
};

export default extendable(function KeyValue({options, value}: RuleTypeProps, self: Self) {
    const {keyName, keyPlaceholder, valueName, valuePlaceholder} = options;

    return (
        <div className={keyValueStyles.inputs}>
            <Input onChange={self.handleParameterChange} placeholder={keyPlaceholder} value={value[keyName]} />
            <Input onChange={self.handleValueChange} placeholder={valuePlaceholder} value={value[valueName]} />
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleParameterChange = (parameter) => {
            const {onChange, options} = self.props;
            onChange({...self.props.value, [options.keyName]: parameter});
        };

        self.handleValueChange = (value) => {
            const {onChange, options} = self.props;
            onChange({...self.props.value, [options.valueName]: value});
        };
    },
});
