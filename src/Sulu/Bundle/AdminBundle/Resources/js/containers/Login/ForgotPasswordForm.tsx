import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/index';
import Button from '../../components/Button/index';
import Input from '../../components/Input/index';
import Header from './Header';
import formStyles from './form.scss';

import type {ForgotPasswordFormData} from './types';

type Props = {
    loading: boolean,
    onChangeForm: () => void,
    onSubmit: (data: ForgotPasswordFormData) => void,
    success: boolean,
};

type Self = {
    handleSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void,
    handleUserChange: (user?: string | null | undefined) => void,
    inputRef: HTMLInputElement | null | undefined,
    props: Props,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
    submitButtonDisabled: boolean,
    user: string | null | undefined,
};

export default extendable(function ForgotPasswordForm(props: Props, self: Self) {
    const {success} = props;

    return (
        <Fragment>
            <Header small={success}>
                {translate(success ? 'sulu_admin.forgot_password_success' : 'sulu_admin.forgot_password')}
            </Header>
            <form className={formStyles.form} onSubmit={self.handleSubmit}>
                <fieldset>
                    <label className={formStyles.inputField}>
                        <div className={formStyles.labelText}>
                            {translate('sulu_admin.username_or_email')}
                        </div>
                        <Input
                            autocomplete="username"
                            icon="su-user"
                            inputRef={self.setInputRef}
                            onChange={self.handleUserChange}
                            value={self.user}
                        />
                    </label>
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
                            {props.success
                                ? translate('sulu_admin.reset_resend') : translate('sulu_admin.reset')
                            }
                        </Button>
                    </div>
                </fieldset>
            </form>
        </Fragment>
    );
}, {
    defaultProps: {
        loading: false,
        success: false,
    },
    methods: {
        get submitButtonDisabled(): boolean {
            return !this.user;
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
        });

        self.setInputRef = action((ref?: HTMLInputElement | null | undefined) => {
            self.inputRef = ref;
        });

        self.handleUserChange = action((user?: string | null | undefined) => {
            self.user = user;
        });

        self.handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();

            if (!self.user) {
                return;
            }

            const {onSubmit} = self.props;

            onSubmit({user: self.user});
        };
    },
});
