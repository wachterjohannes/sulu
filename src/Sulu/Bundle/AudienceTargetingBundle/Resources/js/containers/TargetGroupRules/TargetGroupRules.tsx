import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, ButtonGroup, Table} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import ruleRegistry from './registries/ruleRegistry';
import RuleOverlay from './RuleOverlay';
import targetGroupRulesStyles from './targetGroupRules.scss';
import {getFrequencyTranslation} from './utils';
import type {Rule} from './types';

type Props = {
    onChange: (value: Array<Rule>) => void,
    value: Array<Rule>,
};

type Self = {
    showOverlay: boolean,
    ruleIndex: number | undefined,
    selectedIndices: Array<number>,
    handlePlusButtonClick: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (rule: Rule) => void,
    handleRemoveButtonClick: () => void,
    handleAllSelectionChange: (checked?: boolean | null | undefined) => void,
    handleSelectionChange: (id: number, checked?: boolean | null | undefined) => void,
    handleEditClick: (rowId: string | number, index: number) => void,
};

const TargetGroupRules = extendable(function TargetGroupRules({value}: Props, self: Self) {
    const {ruleIndex} = self;
    return (
        <Fragment>
            <div className={targetGroupRulesStyles.buttons}>
                <ButtonGroup>
                    <Button icon="su-plus" onClick={self.handlePlusButtonClick} />
                    <Button
                        disabled={self.selectedIndices.length === 0}
                        icon="su-trash-alt"
                        onClick={self.handleRemoveButtonClick}
                    />
                </ButtonGroup>
            </div>
            <Table
                buttons={[
                    {icon: 'su-pen', onClick: self.handleEditClick},
                ]}
                onAllSelectionChange={self.handleAllSelectionChange}
                onRowSelectionChange={self.handleSelectionChange}
                selectMode="multiple"
            >
                <Table.Header>
                    <Table.HeaderCell>
                        {translate('sulu_admin.title')}
                    </Table.HeaderCell>
                    <Table.HeaderCell>
                        {translate('sulu_audience_targeting.assigned_at')}
                    </Table.HeaderCell>
                    <Table.HeaderCell>
                        {translate('sulu_audience_targeting.conditions')}
                    </Table.HeaderCell>
                </Table.Header>
                <Table.Body>
                    {value.map((rule, index) => (
                        <Table.Row key={index} selected={self.selectedIndices.includes(index)}>
                            <Table.Cell>{rule.title}</Table.Cell>
                            <Table.Cell>{getFrequencyTranslation(rule.frequency)}</Table.Cell>
                            <Table.Cell>
                                {rule.conditions
                                    .map(
                                        (condition) => condition.type
                                            ? ruleRegistry.get(condition.type).name
                                            : undefined
                                    )
                                    .filter((conditionType) => conditionType)
                                    .join(' & ')
                                }
                            </Table.Cell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table>
            <RuleOverlay
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.showOverlay}
                value={ruleIndex !== undefined ? value[ruleIndex] : undefined}
            />
        </Fragment>
    );
}, {
    setup(self) {
        self.handlePlusButtonClick = action(() => {
            self.showOverlay = true;
            self.ruleIndex = undefined;
        });

        self.handleOverlayClose = action(() => {
            self.showOverlay = false;
            self.ruleIndex = undefined;
        });

        self.handleOverlayConfirm = action((rule) => {
            const {onChange, value = []} = self.props;

            if (self.ruleIndex === undefined) {
                onChange([...value, rule]);
            } else {
                const newValue = [...value];
                newValue.splice(self.ruleIndex, 1, rule);
                onChange(newValue);
            }

            self.showOverlay = false;
            self.ruleIndex = undefined;
        });

        self.handleRemoveButtonClick = action(() => {
            const {onChange, value = []} = self.props;
            onChange(value.filter((rule, index) => !self.selectedIndices.includes(index)));
            self.selectedIndices.splice(0, self.selectedIndices.length);
        });

        self.handleAllSelectionChange = action((checked) => {
            if (!checked) {
                self.selectedIndices.splice(0, self.selectedIndices.length);
            } else {
                const {value} = self.props;
                value.forEach((rule, index) => {
                    if (!self.selectedIndices.includes(index)) {
                        self.selectedIndices.push(index);
                    }
                });
            }
        });

        self.handleSelectionChange = action((id, checked) => {
            if (checked && !self.selectedIndices.includes(id)) {
                self.selectedIndices.push(id);
            }

            if (!checked && self.selectedIndices.includes(id)) {
                self.selectedIndices.splice(self.selectedIndices.findIndex((value) => value === id), 1);
            }
        });

        self.handleEditClick = action((rowId, index) => {
            self.ruleIndex = index;
            self.showOverlay = true;
        });
    },
    methods: {
        showOverlay: false,
        ruleIndex: undefined,
        selectedIndices: [],
    },
});

decorate(TargetGroupRules, {
    showOverlay: observable,
    ruleIndex: observable,
    selectedIndices: observable,
});

export default TargetGroupRules;
