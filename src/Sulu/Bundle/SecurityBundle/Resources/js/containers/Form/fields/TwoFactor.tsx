import React, {Fragment} from 'react';
import {action, decorate, isArrayLike, observable, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, Dialog, Overlay, SingleSelect} from 'sulu-admin-bundle/components';
import {Requester} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import {TwoFactorBackupCodesList, TwoFactorSetupFields} from '../../TwoFactorFields';
import twoFactorStyles from './twoFactor.scss';
import type {ReactNode} from 'react';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

const SETUP_METHODS = ['totp', 'google'];

type Self = {
    setupMethod: string | null | undefined,
    secret: string | null | undefined,
    qrContent: string | null | undefined,
    code: string | null | undefined,
    codeValid: boolean,
    loading: boolean,
    backupCodesDialogOpen: boolean,
    backupCodesLoading: boolean,
    backupCodes: Array<string> | null | undefined,
    backupCodesGenerated: boolean,
    setupRequestCount: number,
    handleSetupOverlayClose: () => void,
    handleMethodChange: (value?: string | null | undefined) => void,
    handleCodeChange: (code?: string | null | undefined) => void,
    handleSetupConfirm: () => void,
    get hasBackupCodes(): boolean,
    handleBackupCodesButtonClick: () => void,
    handleBackupCodesDialogCancel: () => void,
    handleBackupCodesDialogConfirm: () => void,
    generateBackupCodes: () => void,
    handleBackupCodesOverlayClose: () => void,
    handleBackupCodesCopy: () => void,
    renderSetup(): ReactNode,
    renderBackupCodes(): ReactNode,
};

const TwoFactorField = extendable(function TwoFactor({
    disabled,
    schemaOptions,
    value,
}: FieldTypeProps<string | null | undefined>, self: Self): ReactNode {
    const values = toJS(schemaOptions.values);

    if (!values || !isArrayLike(values.value)) {
        throw new Error('The "values" schema option of the TwoFactor field-type must be an array!');
    }

    return (
        <Fragment>
            <SingleSelect disabled={!!disabled} onChange={self.handleMethodChange} value={value}>
                {/* @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array */}
                {values.value.map(({name, title}, index) => {
                    if (typeof name !== 'string' && name !== undefined) {
                        throw new Error(
                            'The children of "values" must only contain values of type string or undefined!'
                        );
                    }

                    // it is not possible to define a param without a name in a form xml. to allow for creating an
                    // empty option, we use undefined as value if the name of a param is an empty string in the xml
                    const normalizedValue = name === '' ? undefined : name;

                    return (
                        <SingleSelect.Option key={index} value={normalizedValue}>
                            {title || name}
                        </SingleSelect.Option>
                    );
                })}
            </SingleSelect>
            {!!value && TwoFactorField.backupCodesEnabled &&
                <div className={twoFactorStyles.actions}>
                    <Button
                        disabled={!!disabled}
                        icon="su-sync"
                        loading={self.backupCodesLoading}
                        onClick={self.handleBackupCodesButtonClick}
                        skin="link"
                    >
                        {translate('sulu_security.two_factor_backup_codes_generate')}
                    </Button>
                </div>
            }
            <Overlay
                confirmDisabled={!self.code}
                confirmLoading={self.loading}
                confirmText={translate('sulu_security.two_factor_setup_activate')}
                onClose={self.handleSetupOverlayClose}
                onConfirm={self.handleSetupConfirm}
                open={!!self.setupMethod && !!self.qrContent}
                size="small"
                title={translate('sulu_security.two_factor_setup_title')}
            >
                {self.renderSetup()}
            </Overlay>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.backupCodesLoading}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleBackupCodesDialogCancel}
                onConfirm={self.handleBackupCodesDialogConfirm}
                open={self.backupCodesDialogOpen}
                title={translate('sulu_security.two_factor_backup_codes_generate')}
            >
                {translate('sulu_security.two_factor_backup_codes_generate_warning')}
            </Dialog>
            <Overlay
                confirmText={translate('sulu_admin.ok')}
                onClose={self.handleBackupCodesOverlayClose}
                onConfirm={self.handleBackupCodesOverlayClose}
                open={!!self.backupCodes}
                size="small"
                title={translate('sulu_security.two_factor_backup_codes')}
            >
                {self.renderBackupCodes()}
            </Overlay>
        </Fragment>
    );
}, {
    statics: {
        endpoints: {} as {[key: string]: string},
        backupCodesEnabled: false as boolean,
    },
    setup(self) {
        self.setupRequestCount = 0;

        self.handleSetupOverlayClose = action(() => {
            self.setupMethod = undefined;
            self.secret = undefined;
            self.qrContent = undefined;
            self.code = undefined;
            self.codeValid = true;
            self.loading = false;
        });

        self.handleMethodChange = action((value) => {
            const {onChange, onFinish, value: currentValue} = self.props;

            if (value === currentValue) {
                return;
            }

            if (value && SETUP_METHODS.includes(value)) {
                self.setupMethod = value;
                self.loading = true;

                // responses of setup requests that were superseded by selecting another method in the
                // meantime must be ignored, otherwise they would override the current setup
                const setupRequestCount = ++self.setupRequestCount;

                Requester.post(TwoFactorField.endpoints.twoFactorSetup, {method: value})
                    .then(action((response) => {
                        if (setupRequestCount !== self.setupRequestCount) {
                            return;
                        }

                        self.secret = response.secret;
                        self.qrContent = response.qrContent;
                        self.loading = false;
                    }))
                    .catch(action(() => {
                        if (setupRequestCount !== self.setupRequestCount) {
                            return;
                        }

                        self.handleSetupOverlayClose();
                    }));

                return;
            }

            // an in-flight setup of a previously selected method must not open the overlay anymore
            self.setupRequestCount++;
            self.handleSetupOverlayClose();

            onChange(value);
            onFinish();
        });

        self.handleCodeChange = action((code) => {
            self.code = code;
        });

        self.handleSetupConfirm = action(() => {
            const {onChange, onFinish} = self.props;

            self.loading = true;

            Requester.post(TwoFactorField.endpoints.twoFactorConfirm, {method: self.setupMethod, code: self.code})
                .then(action(() => {
                    // the method is already activated on the server, but the value is intentionally set
                    // as a dirty change, so the save button of the profile form gets enabled and the
                    // user has a clear way to finish the process
                    onChange(self.setupMethod);
                    onFinish();

                    self.handleSetupOverlayClose();
                }))
                .catch(action(() => {
                    self.loading = false;
                    self.codeValid = false;
                }));
        });

        self.handleBackupCodesButtonClick = action(() => {
            if (!self.hasBackupCodes) {
                // no backup codes have been generated yet, so there is nothing that could be
                // invalidated and no need to warn the user before generating a new set
                self.generateBackupCodes();

                return;
            }

            self.backupCodesDialogOpen = true;
        });

        self.handleBackupCodesDialogCancel = action(() => {
            self.backupCodesDialogOpen = false;
        });

        self.handleBackupCodesDialogConfirm = () => {
            self.generateBackupCodes();
        };

        self.generateBackupCodes = action(() => {
            self.backupCodesLoading = true;

            Requester.post(TwoFactorField.endpoints.twoFactorBackupCodes)
                .then(action((response) => {
                    self.backupCodes = response.backupCodes;
                    self.backupCodesGenerated = true;
                    self.backupCodesDialogOpen = false;
                    self.backupCodesLoading = false;
                }))
                .catch(action(() => {
                    self.backupCodesDialogOpen = false;
                    self.backupCodesLoading = false;
                }));
        });

        self.handleBackupCodesOverlayClose = action(() => {
            self.backupCodes = undefined;
        });

        self.handleBackupCodesCopy = () => {
            if (self.backupCodes) {
                void navigator.clipboard.writeText(self.backupCodes.join('\n'));
            }
        };
    },
    methods: {
        setupMethod: undefined,
        secret: undefined,
        qrContent: undefined,
        code: undefined,
        codeValid: true,
        loading: false,
        backupCodesDialogOpen: false,
        backupCodesLoading: false,
        backupCodes: undefined,
        backupCodesGenerated: false,

        get hasBackupCodes(): boolean {
            const {formInspector} = this.props;

            return this.backupCodesGenerated || !!formInspector.getValueByPath('/twoFactor/hasBackupCodes');
        },

        renderSetup() {
            return (
                <TwoFactorSetupFields
                    code={this.code}
                    codeValid={this.codeValid}
                    hint={translate('sulu_security.two_factor_setup_scan_hint')}
                    onCodeChange={this.handleCodeChange}
                    qrContent={this.qrContent}
                    secret={this.secret}
                />
            );
        },

        renderBackupCodes() {
            if (!this.backupCodes) {
                return null;
            }

            return (
                <TwoFactorBackupCodesList
                    backupCodes={this.backupCodes}
                    onCopy={this.handleBackupCodesCopy}
                />
            );
        },
    },
});

decorate(TwoFactorField, {
    setupMethod: observable,
    secret: observable,
    qrContent: observable,
    code: observable,
    codeValid: observable,
    loading: observable,
    backupCodesDialogOpen: observable,
    backupCodesLoading: observable,
    backupCodes: observable,
    backupCodesGenerated: observable,
});

export default TwoFactorField;
