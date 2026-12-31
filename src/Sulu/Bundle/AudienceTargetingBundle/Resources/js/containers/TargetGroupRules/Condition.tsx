import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, SingleSelect} from 'sulu-admin-bundle/components';
import ruleRegistry from './registries/ruleRegistry';
import ruleTypeRegistry from './registries/ruleTypeRegistry';
import conditionStyles from './condition.scss';
import type {Condition as ConditionType} from './types';

type Props = {
    index: number,
    onChange: (value: ConditionType, index: number) => void,
    onRemove: (index: number) => void,
    value: ConditionType,
};

type Self = {
    handleRuleTypeChange: (rule: string) => void,
    handleRuleChange: (condition: ConditionType['condition']) => void,
    handleRemove: () => void,
};

export default extendable(function Condition({value}: Props, self: Self) {
    const type = value.type ? ruleRegistry.get(value.type).type : undefined;
    const RuleType = type ? ruleTypeRegistry.get(type.name) : undefined;

    return (
        <div className={conditionStyles.conditionContainer}>
            <div className={conditionStyles.condition}>
                <div className={conditionStyles.select}>
                    <SingleSelect onChange={self.handleRuleTypeChange} value={value.type}>
                        {Object.keys(ruleRegistry.getAll()).map((ruleKey) => (
                            <SingleSelect.Option key={ruleKey} value={ruleKey}>
                                {ruleRegistry.get(ruleKey).name}
                            </SingleSelect.Option>
                        ))}
                    </SingleSelect>
                </div>
                <div className={conditionStyles.type}>
                    {!!RuleType &&
                        <RuleType
                            onChange={self.handleRuleChange}
                            options={type!.options}
                            value={value.condition}
                        />
                    }
                </div>
            </div>
            <Button className={conditionStyles.icon} icon="su-trash-alt" onClick={self.handleRemove} skin="icon" />
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleRuleTypeChange = (rule) => {
            const {index, onChange, value} = self.props;
            onChange({...value, type: rule}, index);
        };

        self.handleRuleChange = (condition) => {
            const {index, onChange, value} = self.props;
            onChange({...value, condition}, index);
        };

        self.handleRemove = () => {
            const {index, onRemove} = self.props;
            onRemove(index);
        };
    },
});
