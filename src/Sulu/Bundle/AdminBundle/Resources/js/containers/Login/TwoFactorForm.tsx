import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/index';
import Button from '../../components/Button/index';
import Checkbox from '../../components/Checkbox/index';
import Input from '../../components/Input/index';
import Header from './Header';
import formStyles from './form.scss';

import type {TwoFactorFormData} from './types';

type Props = {
    error: boolean,
    loading: boolean,
    methods: Array<string>,
    onChangeForm: () => void,
    onSubmit: (data: TwoFactorFormData) => void,
};

type Self = {
    authCode: string | null | undefined,
    handleAuthCodeChange: (authCode?: string | null | undefined) => void,
    handleSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void,
    handleTrustedDeviceChange: (trustedDevice: boolean) => void,
    inputRef: HTMLInputElement | null | undefined,
    props: Props,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
    submitButtonDisabled: boolean,
    trustedDevice: boolean,
};

export default extendable(function TwoFactorForm(props: Props, self: Self) {
    const {error, methods} = props;

    const inputFieldClass = classNames(
        formStyles.inputField,
        {
            [formStyles.error]: error,
        }
    );

    return (
        <Fragment>
            <Header small={error}>
                {
                    translate(
                        error
                            ? 'sulu_admin.two_factor_authentication_failed'
                            : 'sulu_admin.two_factor_authentication'
                    )
                }
            </Header>

            <form className={formStyles.form} onSubmit={self.handleSubmit}>
                <fieldset>
                    <label className={inputFieldClass}>
                        <div className={formStyles.labelText}>
                            {translate('sulu_admin.two_factor_verification_code')}
                        </div>
                        <Input
                            autocomplete="one-time-code"
                            icon="su-lock"
                            inputRef={self.setInputRef}
                            onChange={self.handleAuthCodeChange}
                            valid={!error}
                            value={self.authCode}
                        />
                    </label>
                    {methods.includes('trusted_devices') &&
                        <Checkbox
                            checked={self.trustedDevice}
                            onChange={self.handleTrustedDeviceChange}
                            size="small"
                        >
                            {translate('sulu_admin.two_factor_trust_device')}
                        </Checkbox>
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
                            {translate('sulu_admin.verify')}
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
        methods: [],
    },
    methods: {
        get submitButtonDisabled(): boolean {
            return !this.authCode;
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
            authCode: undefined,
            trustedDevice: false,
        });

        self.setInputRef = action((ref?: HTMLInputElement | null | undefined) => {
            self.inputRef = ref;
        });

        self.handleAuthCodeChange = action((authCode?: string | null | undefined) => {
            self.authCode = authCode;
        });

        self.handleTrustedDeviceChange = action((trustedDevice: boolean) => {
            self.trustedDevice = trustedDevice;
        });

        self.handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();

            if (!self.authCode) {
                return;
            }

            const {onSubmit} = self.props;

            onSubmit({
                _auth_code: self.authCode,
                _trusted: self.trustedDevice,
            });
        };
    },
});
