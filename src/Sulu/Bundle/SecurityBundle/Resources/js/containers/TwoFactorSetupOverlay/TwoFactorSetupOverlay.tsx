import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Overlay} from 'sulu-admin-bundle/components';
import {initializer, Requester} from 'sulu-admin-bundle/services';
import {userStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import {TwoFactorBackupCodesList, TwoFactorSetupFields} from '../TwoFactorFields';
import TwoFactorMethodButton from './TwoFactorMethodButton';
import twoFactorSetupOverlayStyles from './twoFactorSetupOverlay.scss';
import type {ReactNode} from 'react';

type Self = {
    method: string | null | undefined,
    secret: string | null | undefined,
    qrContent: string | null | undefined,
    code: string | null | undefined,
    codeValid: boolean,
    loading: boolean,
    activated: boolean,
    backupCodes: Array<string> | null | undefined,
    autoSelectAttempted: boolean,
    get open(): boolean,
    get step(): string,
    autoSelectMethod: () => void,
    handleMethodClick: (method: string) => void,
    handleCodeChange: (code?: string | null | undefined) => void,
    handleBack: () => void,
    handleActivate: () => void,
    handleActivated: () => void,
    handleCreateBackupCodes: () => void,
    handleSkipBackupCodes: () => void,
    handleBackupCodesCopy: () => void,
    handleFinish: () => void,
    renderMethods(): ReactNode,
    renderSetup(): ReactNode,
    renderBackupCodesAsk(): ReactNode,
    renderBackupCodes(): ReactNode,
};

const SetupOverlay = extendable(function TwoFactorSetupOverlay(props: {}, self: Self): ReactNode {
    const {step} = self;

    // choosing a method already advances, so that step needs no confirm button
    const confirmProps = {
        'backup-codes': {
            confirmText: translate('sulu_security.two_factor_setup_finish'),
            onConfirm: self.handleFinish,
        },
        'backup-codes-ask': {
            actions: [{
                onClick: self.handleSkipBackupCodes,
                title: translate('sulu_security.two_factor_setup_skip_backup_codes'),
            }],
            confirmText: translate('sulu_security.two_factor_setup_create_backup_codes'),
            onConfirm: self.handleCreateBackupCodes,
        },
        method: {},
        setup: {
            actions: SetupOverlay.methods.length > 1 ? [{
                onClick: self.handleBack,
                title: translate('sulu_security.two_factor_setup_back'),
            }] : [],
            confirmDisabled: !self.code,
            confirmText: translate('sulu_security.two_factor_setup_activate'),
            onConfirm: self.handleActivate,
        },
    }[step];

    return (
        <Overlay
            closable={false}
            confirmLoading={self.loading}
            onClose={self.handleFinish}
            open={self.open}
            size="small"
            title={translate('sulu_security.two_factor_required_title')}
            {...confirmProps}
        >
            <Fragment>
                {step === 'method' && self.renderMethods()}
                {step === 'setup' && self.renderSetup()}
                {step === 'backup-codes-ask' && self.renderBackupCodesAsk()}
                {step === 'backup-codes' && self.renderBackupCodes()}
            </Fragment>
        </Overlay>
    );
}, {
    statics: {
        endpoints: {} as {[key: string]: string},
        methods: [] as Array<string>,
        backupCodesEnabled: false as boolean,
    },
    setup(self) {
        // guards the auto-selection of the single available method against retrying forever when
        // the setup request for it keeps failing
        self.autoSelectAttempted = false;

        // a single available method needs no selection, so its setup starts right away
        self.autoSelectMethod = () => {
            if (self.autoSelectAttempted || !self.open || self.method || SetupOverlay.methods.length !== 1) {
                return;
            }

            self.autoSelectAttempted = true;
            self.handleMethodClick(SetupOverlay.methods[0]);
        };

        self.handleMethodClick = action((method) => {
            self.loading = true;
            self.method = method;

            Requester.post(SetupOverlay.endpoints.twoFactorSetup, {method})
                .then(action((response) => {
                    self.secret = response.secret;
                    self.qrContent = response.qrContent;
                    self.loading = false;
                }))
                .catch(action(() => {
                    self.method = undefined;
                    self.loading = false;
                }));
        });

        self.handleCodeChange = action((code) => {
            self.code = code;
            self.codeValid = true;
        });

        self.handleBack = action(() => {
            self.method = undefined;
            self.secret = undefined;
            self.qrContent = undefined;
            self.code = undefined;
            self.codeValid = true;
        });

        self.handleActivate = action(() => {
            self.loading = true;

            Requester.post(SetupOverlay.endpoints.twoFactorConfirm, {method: self.method, code: self.code})
                .then(() => self.handleActivated())
                .catch(action(() => {
                    self.loading = false;
                    self.codeValid = false;
                }));
        });

        self.handleActivated = action(() => {
            self.loading = false;

            if (!SetupOverlay.backupCodesEnabled) {
                self.handleFinish();

                return;
            }

            self.activated = true;
        });

        self.handleCreateBackupCodes = action(() => {
            self.loading = true;

            Requester.post(SetupOverlay.endpoints.twoFactorBackupCodes)
                .then(action((response) => {
                    self.backupCodes = response.backupCodes;
                    self.loading = false;
                }))
                // the method is active even without backup codes, so a failure here must not
                // keep the user in the overlay
                .catch(() => self.handleFinish());
        });

        self.handleSkipBackupCodes = () => {
            self.handleFinish();
        };

        self.handleBackupCodesCopy = () => {
            if (self.backupCodes) {
                void navigator.clipboard.writeText(self.backupCodes.join('\n'));
            }
        };

        // the second factor is stored on the server already, and only the reloaded config decides
        // whether the setup counts as completed
        self.handleFinish = () => {
            initializer.initialize(true);
        };
    },
    methods: {
        method: undefined,
        secret: undefined,
        qrContent: undefined,
        code: undefined,
        codeValid: true,
        loading: false,
        activated: false,
        backupCodes: undefined,

        componentDidMount() {
            this.autoSelectMethod();
        },

        componentDidUpdate() {
            this.autoSelectMethod();
        },

        get open(): boolean {
            return userStore.twoFactorSetupRequired;
        },

        get step(): string {
            if (this.backupCodes) {
                return 'backup-codes';
            }

            if (this.activated) {
                return 'backup-codes-ask';
            }

            return this.method ? 'setup' : 'method';
        },

        renderMethods() {
            return (
                <div className={twoFactorSetupOverlayStyles.methods}>
                    <p className={twoFactorSetupOverlayStyles.hint}>
                        {translate('sulu_security.two_factor_required_hint')}
                    </p>
                    <div className={twoFactorSetupOverlayStyles.methodList}>
                        {SetupOverlay.methods.map((method) => (
                            <TwoFactorMethodButton
                                disabled={this.loading}
                                key={method}
                                method={method}
                                onClick={this.handleMethodClick}
                            />
                        ))}
                    </div>
                </div>
            );
        },

        renderSetup() {
            const isEmail = this.method === 'email';

            return (
                <TwoFactorSetupFields
                    code={this.code}
                    codeValid={this.codeValid}
                    hint={translate(isEmail
                        ? 'sulu_security.two_factor_setup_email_hint'
                        : 'sulu_security.two_factor_setup_scan_hint'
                    )}
                    onCodeChange={this.handleCodeChange}
                    qrContent={this.qrContent}
                    secret={this.secret}
                    showSecret={!isEmail}
                />
            );
        },

        renderBackupCodesAsk() {
            return (
                <div className={twoFactorSetupOverlayStyles.setup}>
                    <p className={twoFactorSetupOverlayStyles.hint}>
                        {translate('sulu_security.two_factor_backup_codes_ask_hint')}
                    </p>
                </div>
            );
        },

        renderBackupCodes() {
            return (
                <TwoFactorBackupCodesList
                    backupCodes={this.backupCodes}
                    onCopy={this.handleBackupCodesCopy}
                />
            );
        },
    },
});

decorate(SetupOverlay, {
    method: observable,
    secret: observable,
    qrContent: observable,
    code: observable,
    codeValid: observable,
    loading: observable,
    activated: observable,
    backupCodes: observable,
});

export default SetupOverlay;
