import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Condition from './Condition';
import type {Condition as ConditionType} from './types';

type Props = {
    onChange: (value: Array<ConditionType>) => void,
    value: Array<ConditionType>,
};

type Self = {
    handleAddClick: () => void,
    handleChange: (condition: ConditionType, index: number) => void,
    handleRemove: (removeIndex: number) => void,
};

export default extendable(function ConditionList({value}: Props, self: Self) {
    return (
        <Fragment>
            {value.map((condition, index) => (
                <Condition
                    index={index}
                    key={index}
                    onChange={self.handleChange}
                    onRemove={self.handleRemove}
                    value={value[index]}
                />
            ))}
            <Button icon="su-plus" onClick={self.handleAddClick} skin="secondary">
                {translate('sulu_audience_targeting.add_condition')}
            </Button>
        </Fragment>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleAddClick = () => {
            const {onChange, value} = self.props;
            onChange([...value, {condition: {}, type: undefined}]);
        };

        self.handleChange = (condition, index) => {
            const {onChange, value} = self.props;

            const newValue = [...value];
            newValue[index] = condition;

            onChange(newValue);
        };

        self.handleRemove = (removeIndex) => {
            const {onChange, value} = self.props;
            onChange(value.filter((condition, index) => index !== removeIndex));
        };
    },
});
