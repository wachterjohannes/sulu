import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Form, Input, Overlay, SingleSelect} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import ruleOverlayStyles from './ruleOverlay.scss';
import ConditionList from './ConditionList';
import {getFrequencyTranslation} from './utils';
import type {Condition, Rule} from './types';

type Props = {
    onClose: () => void,
    onConfirm: (value: Rule) => void,
    open: boolean,
    value: Rule | null | undefined,
};

type Self = {
    title: string | undefined,
    frequency: number | undefined,
    conditions: Array<Condition> | null | undefined,
    showTitleError: boolean,
    showFrequencyError: boolean,
    reset: () => void,
    handleTitleChange: (title?: string | null | undefined) => void,
    handleTitleBlur: () => void,
    handleFrequencyChange: (frequency: number) => void,
    handleConditionChange: (conditions: Array<Condition>) => void,
    handleConfirm: () => void,
    validateTitle: () => void,
    validateFrequency: () => void,
    validate: () => boolean,
};

const RuleOverlay = extendable(function RuleOverlay({onClose, open}: Props, self: Self) {
    return (
        <Overlay
            confirmText={translate('sulu_admin.ok')}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={translate('sulu_audience_targeting.configure_rule')}
        >
            <div className={ruleOverlayStyles.overlay}>
                <Form>
                    <Form.Field
                        error={self.showTitleError ? translate('sulu_admin.error_required') : undefined}
                        label={translate('sulu_admin.title')}
                        required={true}
                    >
                        <Input onBlur={self.handleTitleBlur} onChange={self.handleTitleChange} value={self.title} />
                    </Form.Field>
                    <Form.Field
                        error={self.showFrequencyError ? translate('sulu_admin.error_required') : undefined}
                        label={translate('sulu_audience_targeting.assigned_at')}
                        required={true}
                    >
                        <SingleSelect onChange={self.handleFrequencyChange} value={self.frequency}>
                            <SingleSelect.Option value={1}>
                                {getFrequencyTranslation(1)}
                            </SingleSelect.Option>
                            <SingleSelect.Option value={2}>
                                {getFrequencyTranslation(2)}
                            </SingleSelect.Option>
                            <SingleSelect.Option value={3}>
                                {getFrequencyTranslation(3)}
                            </SingleSelect.Option>
                        </SingleSelect>
                    </Form.Field>
                    <Form.Field
                        description={translate('sulu_audience_targeting.conditions_info_text')}
                        label={translate('sulu_audience_targeting.conditions')}
                    >
                        <ConditionList onChange={self.handleConditionChange} value={self.conditions || []} />
                    </Form.Field>
                </Form>
            </div>
        </Overlay>
    );
}, {
    setup(self) {
        self.reset = action(() => {
            const {value} = self.props;

            self.showTitleError = false;
            self.showFrequencyError = false;
            self.title = value?.title;
            self.frequency = value?.frequency;
            self.conditions = value?.conditions;
        });

        self.handleTitleChange = action((title) => {
            self.title = title ?? undefined;
        });

        self.handleTitleBlur = action(() => {
            self.validateTitle();
        });

        self.handleFrequencyChange = action((frequency) => {
            self.frequency = frequency;
            self.validateFrequency();
        });

        self.handleConditionChange = action((conditions) => {
            self.conditions = conditions;
        });

        self.handleConfirm = action(() => {
            if (!self.validate() || !self.title || !self.frequency) {
                return;
            }

            const {onConfirm} = self.props;
            onConfirm({
                conditions: self.conditions || [],
                frequency: self.frequency,
                title: self.title,
            });
        });

        self.validateTitle = action(() => {
            self.showTitleError = !self.title;
        });

        self.validateFrequency = action(() => {
            self.showFrequencyError = !self.frequency;
        });

        self.validate = action(() => {
            self.validateTitle();
            self.validateFrequency();

            return !self.showTitleError && !self.showFrequencyError;
        });
    },
    methods: {
        title: undefined,
        frequency: undefined,
        conditions: undefined,
        showTitleError: false,
        showFrequencyError: false,

        componentDidUpdate(prevProps: Props) {
            if (!prevProps.open && this.props.open) {
                this.reset();
            }
        },
    },
});

decorate(RuleOverlay, {
    title: observable,
    frequency: observable,
    conditions: observable,
    showTitleError: observable,
    showFrequencyError: observable,
});

export default RuleOverlay;
