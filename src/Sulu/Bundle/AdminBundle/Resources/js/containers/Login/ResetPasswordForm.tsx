import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {Config} from '../../services';
import {translate} from '../../utils/index';
import Button from '../../components/Button/index';
import Input from '../../components/Input/index';
import fieldStyles from '../../components/Form/field.scss';
import {userStore} from '../../stores';
import formStyles from './form.scss';
import Header from './Header';

import type {ResetPasswordFormData} from './types';

type Props = {
    loading: boolean,
    onChangeForm: () => void,
    onSubmit: (data: ResetPasswordFormData) => void,
};

type Self = {
    errorMessage: string | null | undefined,
    handlePassword1Change: (password1?: string | null | undefined) => void,
    handlePassword2Change: (password2?: string | null | undefined) => void,
    handleSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void,
    inputRef: HTMLInputElement | null | undefined,
    password1: string | null | undefined,
    password2: string | null | undefined,
    props: Props,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
    submitButtonDisabled: boolean,
};

export default extendable(function ResetPasswordForm(props: Props, self: Self) {
    const inputFieldClass = classNames(
        formStyles.inputField,
        {
            [formStyles.error]: self.errorMessage !== null,
        }
    );

    return (
        <Fragment>
            <Header small={self.errorMessage !== null}>
                {translate(self.errorMessage || 'sulu_admin.reset_password')}
            </Header>
            <form className={formStyles.form} onSubmit={self.handleSubmit}>
                <fieldset>
                    <label className={inputFieldClass}>
                        <div className={formStyles.labelText}>
                            {translate('sulu_admin.password')}
                        </div>
                        <Input
                            autocomplete="new-password"
                            icon="su-lock"
                            inputRef={self.setInputRef}
                            onChange={self.handlePassword1Change}
                            type="password"
                            valid={!self.errorMessage}
                            value={self.password1}
                        />
                    </label>
                    <label className={inputFieldClass}>
                        <div className={formStyles.labelText}>
                            {translate('sulu_admin.repeat_password')}
                        </div>
                        <Input
                            autocomplete="new-password"
                            icon="su-lock"
                            onChange={self.handlePassword2Change}
                            type="password"
                            valid={!self.errorMessage}
                            value={self.password2}
                        />
                    </label>
                    {Config.passwordInfoTranslationKey &&
                        <label className={fieldStyles.descriptionLabel}>
                            {translate(Config.passwordInfoTranslationKey)}
                        </label>
                    }
                    <div className={formStyles.buttons}>
                        <Button onClick={props.onChangeForm} skin="link">
                            {translate('sulu_admin.back_to_login')}
                        </Button>
                        <Button
                            disabled={self.submitButtonDisabled}
                            loading={props.loading}
                            skin="primary"
                            type="submit"
                        >
                            {translate('sulu_admin.reset_password')}
                        </Button>
                    </div>
                </fieldset>
            </form>
        </Fragment>
    );
}, {
    defaultProps: {
        loading: false,
    },
    methods: {
        get submitButtonDisabled(): boolean {
            return !(this.password1 && this.password2);
        },

        componentDidMount() {
            if (this.inputRef) {
                this.inputRef.focus();
            }
        },
    },
    setup(self) {
        extendObservable(self, {
            inputRef: undefined,
            errorMessage: null,
            password1: undefined,
            password2: undefined,
        });

        self.setInputRef = action((ref?: HTMLInputElement | null | undefined) => {
            self.inputRef = ref;
        });

        self.handlePassword1Change = action((password1?: string | null | undefined) => {
            self.password1 = password1;

            self.errorMessage = null;
        });

        self.handlePassword2Change = action((password2?: string | null | undefined) => {
            self.password2 = password2;

            self.errorMessage = null;
        });

        self.handleSubmit = action((event: React.SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();

            if (!self.password1 || !self.password2 || self.password1 !== self.password2) {
                self.errorMessage = 'sulu_admin.reset_password_error';

                return;
            }

            if (!userStore.validatePassword(self.password1 || '')) {
                self.errorMessage = 'sulu_admin.reset_password_pattern_error';

                return;
            }

            self.errorMessage = null;

            const {onSubmit} = self.props;

            onSubmit({password: self.password1 || ''});
        });
    },
});
