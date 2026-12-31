import React from 'react';
import {action, autorun, extendObservable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Icon from '../../components/Icon/index';
import {translate} from '../../utils/index';
import Loader from '../../components/Loader/Loader';
import Router from '../../services/Router';
import userStore from '../../stores/userStore';
import ForgotPasswordForm from './ForgotPasswordForm';
import LoginForm from './LoginForm';
import ResetPasswordForm from './ResetPasswordForm';
import loginStyles from './login.scss';
import TwoFactorForm from './TwoFactorForm';
import type {FormTypes, ForgotPasswordFormData, LoginFormData, ResetPasswordFormData, TwoFactorFormData} from './types';

const BACK_LINK_ARROW_LEFT_ICON = 'su-angle-left';

type Props = {
    backLink: string,
    initialized: boolean,
    onLoginSuccess: () => void,
    router: Router,
};

type Self = {
    clearState: () => void,
    forgotPasswordFormVisible: boolean,
    handleChangeToForgotPasswordForm: () => void,
    handleChangeToLoginForm: () => void,
    handleForgotPasswordFormSubmit: (data: ForgotPasswordFormData) => void,
    handleLoginFormSubmit: (data: LoginFormData) => void,
    handleResetPasswordFormSubmit: (data: ResetPasswordFormData) => void,
    handleTwoFactorFormSubmit: (data: TwoFactorFormData) => void,
    loginFormVisible: boolean,
    props: Props,
    redirectDisposer: () => void,
    resetPasswordFormVisible: boolean,
    twoFactorVisible: boolean,
    visibleForm: FormTypes,
};

export default extendable(function Login(props: Props, self: Self) {
    const {backLink, initialized} = props;

    return (
        <div className={loginStyles.login}>
            <div className={loginStyles.loginContainer}>
                <div className={loginStyles.formContainer}>
                    <div className={loginStyles.logoContainer}>
                        <Icon name="su-sulu" />
                    </div>
                    {!initialized &&
                        <div className={loginStyles.loaderContainer}>
                            <Loader size={20} />
                        </div>
                    }
                    {initialized && self.loginFormVisible &&
                        <LoginForm
                            error={userStore.loginError}
                            loading={userStore.loading}
                            mode={userStore.hasSingleSignOn() ? (
                                userStore.loginMethod === 'json_login' ? 'password_only' : 'username_only'
                            ) : 'username_password'}
                            onChangeForm={self.handleChangeToForgotPasswordForm}
                            onSubmit={self.handleLoginFormSubmit}
                        />
                    }
                    {initialized && self.forgotPasswordFormVisible &&
                        <ForgotPasswordForm
                            loading={userStore.loading}
                            onChangeForm={self.handleChangeToLoginForm}
                            onSubmit={self.handleForgotPasswordFormSubmit}
                            success={userStore.forgotPasswordSuccess}
                        />
                    }
                    {initialized && self.resetPasswordFormVisible &&
                        <ResetPasswordForm
                            loading={userStore.loading}
                            onChangeForm={self.handleChangeToLoginForm}
                            onSubmit={self.handleResetPasswordFormSubmit}
                        />
                    }
                    {initialized && self.twoFactorVisible &&
                        <TwoFactorForm
                            error={userStore.twoFactorError}
                            loading={userStore.loading}
                            methods={userStore.twoFactorMethods}
                            onChangeForm={self.handleChangeToLoginForm}
                            onSubmit={self.handleTwoFactorFormSubmit}
                        />
                    }
                </div>
                <div className={loginStyles.backLinkContainer}>
                    {initialized &&
                        <a className={loginStyles.backLink} href={backLink}>
                            <Icon className={loginStyles.backLinkIcon} name={BACK_LINK_ARROW_LEFT_ICON} />
                            {translate('sulu_admin.back_to_website')}
                        </a>
                    }
                </div>
            </div>
        </div>
    );
}, {
    defaultProps: {
        backLink: '/',
        initialized: false,
    },
    methods: {
        componentWillUnmount() {
            this.redirectDisposer();
        },

        get loginFormVisible(): boolean {
            return this.visibleForm === 'login';
        },

        get forgotPasswordFormVisible(): boolean {
            return this.visibleForm === 'forgot-password';
        },

        get resetPasswordFormVisible(): boolean {
            return this.visibleForm === 'reset-password';
        },

        get twoFactorVisible(): boolean {
            return this.visibleForm === 'two-factor';
        },
    },
    setup(self) {
        extendObservable(self, {
            visibleForm: self.props.router.attributes.forgotPasswordToken ? 'reset-password' : 'login',
        });

        self.clearState = action(() => {
            if (self.loginFormVisible) {
                userStore.setLoginError(false);
            } else if (self.forgotPasswordFormVisible) {
                userStore.setForgotPasswordSuccess(false);
            } else if (self.twoFactorVisible) {
                userStore.setTwoFactorMethods([]);
                userStore.setTwoFactorError(false);
            }
        });

        self.handleChangeToLoginForm = action(() => {
            // the login method decides between username and password step, so going back starts at the username step
            userStore.setLoginMethod('');
            self.props.router.reset();
            self.visibleForm = 'login';
        });

        self.handleChangeToForgotPasswordForm = action(() => {
            self.visibleForm = 'forgot-password';
        });

        self.handleLoginFormSubmit = (data: LoginFormData) => {
            userStore.login(data).then(() => {
                if (userStore.twoFactorMethods && userStore.twoFactorMethods.length > 0) {
                    action(() => {
                        self.visibleForm = 'two-factor';
                    })();

                    return;
                }

                if (userStore.loginMethod === 'json_login') {
                    return;
                }

                self.props.onLoginSuccess();
            });
        };

        self.handleForgotPasswordFormSubmit = (data: ForgotPasswordFormData) => {
            userStore.forgotPassword(data).then(() => {
                self.props.onLoginSuccess();
            });
        };

        self.handleTwoFactorFormSubmit = (data: TwoFactorFormData) => {
            userStore.twoFactorLogin(data).then(() => {
                self.props.onLoginSuccess();
            });
        };

        self.handleResetPasswordFormSubmit = (data: ResetPasswordFormData) => {
            const {router} = self.props;

            const {forgotPasswordToken} = router.attributes;

            if (typeof forgotPasswordToken !== 'string') {
                throw new Error('The "forgotPasswordToken" router attribute must be a string!');
            }

            userStore.resetPassword({
                ...data,
                token: forgotPasswordToken,
            })
                .then((passwordReset) => {
                    if (passwordReset === true) {
                        self.handleChangeToLoginForm();
                    }
                });
        };

        self.redirectDisposer = autorun(() => {
            if (userStore.redirectUrl !== '') {
                window.location.href = userStore.redirectUrl;
            }
        });
    },
});
