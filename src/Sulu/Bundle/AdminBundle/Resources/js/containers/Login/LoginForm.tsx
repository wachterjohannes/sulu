import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/index';
import Button from '../../components/Button/index';
import Input from '../../components/Input/index';
import formStyles from './form.scss';
import Header from './Header';

import type {LoginFormData} from './types';

type Props = {
    error: boolean,
    loading: boolean,
    mode: string,
    onChangeForm: () => void,
    onSubmit: (data: LoginFormData) => void,
};

type Self = {
    handlePasswordChange: (password?: string | null | undefined) => void,
    handleSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void,
    handleUserChange: (user?: string | null | undefined) => void,
    inputRef: HTMLInputElement | null | undefined,
    password: string | null | undefined,
    props: Props,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
    submitButtonDisabled: boolean,
    user: string | null | undefined,
};

export default extendable(function LoginForm(props: Props, self: Self) {
    const {error} = props;

    const inputFieldClass = classNames(
        formStyles.inputField,
        {
            [formStyles.error]: error,
        }
    );

    return (
        <Fragment>
            <Header small={error}>
                {translate(error ? 'sulu_admin.login_error' : 'sulu_admin.welcome')}
            </Header>
            <form className={formStyles.form} onSubmit={self.handleSubmit}>
                <fieldset>
                    {(props.mode !== 'password_only') && (
                        <label className={inputFieldClass}>
                            <div className={formStyles.labelText}>
                                {translate('sulu_admin.username_or_email')}
                            </div>
                            <Input
                                autocomplete="username"
                                autoFocus={props.mode === 'username_only'}
                                icon="su-user"
                                inputRef={self.setInputRef}
                                onChange={self.handleUserChange}
                                valid={!props.error}
                                value={self.user}
                            />
                        </label>
                    )}
                    {(props.mode !== 'username_only') && (
                        <label className={inputFieldClass}>
                            <div className={formStyles.labelText}>
                                {translate('sulu_admin.password')}
                            </div>
                            <Input
                                autocomplete="current-password"
                                autoFocus={props.mode === 'password_only'}
                                icon="su-lock"
                                onChange={self.handlePasswordChange}
                                type="password"
                                valid={!props.error}
                                value={self.password}
                            />
                        </label>
                    )}
                    <div className={formStyles.buttons}>
                        <Button onClick={props.onChangeForm} skin="link">
                            {translate('sulu_admin.forgot_password')}
                        </Button>
                        <Button
                            disabled={self.submitButtonDisabled}
                            loading={props.loading}
                            skin="primary"
                            type="submit"
                        >
                            {translate('sulu_admin.login')}
                        </Button>
                    </div>
                </fieldset>
            </form>
        </Fragment>
    );
}, {
    defaultProps: {
        error: false,
        loading: false,
        mode: 'username_password',
    },
    methods: {
        get submitButtonDisabled(): boolean {
            return !(this.user && this.password)
                && !((this.user || this.password)
                    && this.props.mode !== 'username_password');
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
            user: undefined,
            password: undefined,
        });

        self.setInputRef = action((ref?: HTMLInputElement | null | undefined) => {
            self.inputRef = ref;
        });

        self.handleUserChange = action((user?: string | null | undefined) => {
            self.user = user;
        });

        self.handlePasswordChange = action((password?: string | null | undefined) => {
            self.password = password;
        });

        self.handleSubmit = action((event: React.SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();

            if (self.user && self.props.mode !== 'username_password') {
                const {onSubmit} = self.props;

                onSubmit({
                    username: self.user,
                    password: self.password ?? '',
                });

                if (self.user && self.password) {
                    self.user = undefined;
                    self.password = undefined;
                }

                return;
            }

            if (!self.user || !self.password) {
                return;
            }

            const {onSubmit} = self.props;

            onSubmit({
                username: self.user,
                password: self.password,
            });
        });
    },
});
