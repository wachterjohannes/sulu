import React, {Fragment} from 'react';
import {action, autorun, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Loader, MultiSelect} from 'sulu-admin-bundle/components';
import {webspaceStore} from 'sulu-page-bundle/stores';
import securityContextStore from '../../stores/securityContextStore';
import permissionsStyle from './permissions.scss';
import PermissionMatrix from './PermissionMatrix';
import type {ReactNode} from 'react';
import type {SecurityContextGroups, SecurityContexts} from '../../stores/securityContextStore/types';
import type {ContextPermission} from './types';

type Props = {
    disabled: boolean,
    onChange: (value: Array<ContextPermission>) => void,
    system: string,
    value: Array<ContextPermission>,
};

type Self = {
    systemDisposer: () => void,
    securityContextGroups: SecurityContextGroups,
    removedWebspacePermissions: Map<string, ContextPermission>,
    setSecurityContextGroups(securityContextGroups: SecurityContextGroups): void,
    get system(): string,
    get webspaceContextPermissionPrefix(): string,
    get webspaceSecurityContextGroupKey(): string | null | undefined,
    get selectedWebspaces(): Array<string>,
    handleChange: (value: Array<ContextPermission>) => void,
    getWebspaceSecurityContexts(webspace: string): SecurityContexts,
    handleWebspaceChange: (newSelectedWebspaces: Array<string>) => void,
    renderWebspaceMatrixes(): ReactNode,
    renderMatrixes(): Array<ReactNode>,
};

const PermissionsContainer = extendable(function Permissions(props: Props, self: Self): ReactNode {
    if (!self.securityContextGroups) {
        return <Loader />;
    }

    return (
        <Fragment>
            {self.renderWebspaceMatrixes()}
            {self.renderMatrixes()}
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    statics: {
        webspacePlaceholder: '#webspace#',
    },
    setup(self) {
        self.removedWebspacePermissions = new Map();

        self.handleChange = (value) => {
            const {onChange} = self.props;

            onChange(value);
        };

        self.handleWebspaceChange = action((newSelectedWebspaces) => {
            const newContextPermissions: Array<ContextPermission> = [];

            for (const contextPermission of self.props.value) {
                if (contextPermission.context.startsWith(self.webspaceContextPermissionPrefix)) {
                    const suffix = contextPermission.context.replace(self.webspaceContextPermissionPrefix, '');
                    const webspaceKey = !suffix.includes('.') ? suffix : suffix.substring(0, suffix.indexOf('.'));

                    if (!newSelectedWebspaces.includes(webspaceKey)) {
                        self.removedWebspacePermissions.set(contextPermission.context, contextPermission);
                        continue;
                    } else {
                        self.removedWebspacePermissions.delete(contextPermission.context);
                    }
                }

                newContextPermissions.push(contextPermission);
            }

            const webspacesToAdd = newSelectedWebspaces.filter((newSelectedWebspace) => {
                return !self.selectedWebspaces.includes(newSelectedWebspace);
            });

            for (const webspaceToAdd of webspacesToAdd) {
                const securityContexts = self.getWebspaceSecurityContexts(webspaceToAdd.toString());

                Object.keys(securityContexts).map((securityContextKey) => {
                    const existingContextPermission = self.removedWebspacePermissions.get(securityContextKey);

                    if (existingContextPermission) {
                        newContextPermissions.push(existingContextPermission);
                        self.removedWebspacePermissions.delete(securityContextKey);
                    } else {
                        // Create new permission only if it didn't exist before
                        const permissions = {};
                        const actions = securityContexts[securityContextKey];

                        for (const action of actions) {
                            permissions[action] = false;
                        }

                        const newContextPermission: ContextPermission = {
                            'id': undefined,
                            'context': securityContextKey,
                            permissions,
                        };
                        newContextPermissions.push(newContextPermission);
                    }
                });
            }

            self.handleChange(newContextPermissions);
        });
    },
    methods: {
        securityContextGroups: undefined,

        componentDidMount: action(function(this: Self & {props: Props}) {
            this.systemDisposer = autorun(
                () => this.setSecurityContextGroups(securityContextStore.getSecurityContextGroups(this.system))
            );
        }),

        setSecurityContextGroups: action(function(
            this: Self & {props: Props},
            securityContextGroups: SecurityContextGroups
        ) {
            this.securityContextGroups = securityContextGroups;
        }),

        componentWillUnmount() {
            this.systemDisposer();
        },

        get system(): string {
            return this.props.system;
        },

        get webspaceContextPermissionPrefix(): string {
            if (this.webspaceSecurityContextGroupKey) {
                const securityContextGroup = this.securityContextGroups[this.webspaceSecurityContextGroupKey];
                for (const securityContextKey of Object.keys(securityContextGroup)) {
                    if (securityContextKey.includes(PermissionsContainer.webspacePlaceholder)) {
                        return securityContextKey.substring(0, securityContextKey.indexOf('#'));
                    }
                }
            }

            throw new Error('Webspace context permission prefix not found');
        },

        get webspaceSecurityContextGroupKey(): string | null | undefined {
            for (const securityContextGroupKey of Object.keys(this.securityContextGroups)) {
                const securityContextGroup = this.securityContextGroups[securityContextGroupKey];
                for (const securityContextKey of Object.keys(securityContextGroup)) {
                    if (securityContextKey.includes(PermissionsContainer.webspacePlaceholder)) {
                        return securityContextGroupKey;
                    }
                }
            }

            return null;
        },

        get selectedWebspaces(): Array<string> {
            const selectedWebspaces: Array<string> = [];
            for (const contextPermission of this.props.value) {
                if (contextPermission.context.startsWith(this.webspaceContextPermissionPrefix)) {
                    const webspaceKey = contextPermission.context.replace(this.webspaceContextPermissionPrefix, '');

                    if (webspaceKey.includes('.')) {
                        continue;
                    }

                    selectedWebspaces.push(webspaceKey);
                }
            }

            return selectedWebspaces.sort();
        },

        getWebspaceSecurityContexts(webspace: string): SecurityContexts {
            if (!this.webspaceSecurityContextGroupKey) {
                return {};
            }

            const webspaceSecurityContextGroup = this.securityContextGroups[this.webspaceSecurityContextGroupKey];

            const securityContexts = {};

            Object.keys(webspaceSecurityContextGroup).sort().map((securityContextKey) => {
                securityContexts[securityContextKey.replace(PermissionsContainer.webspacePlaceholder, webspace)]
                    = webspaceSecurityContextGroup[securityContextKey];
            });

            return securityContexts;
        },

        renderWebspaceMatrixes() {
            const {disabled, value} = this.props;
            if (!this.webspaceSecurityContextGroupKey) {
                return null;
            }

            return (
                <Fragment>
                    <h2>{this.webspaceSecurityContextGroupKey}</h2>
                    <div className={permissionsStyle.selectContainer}>
                        <MultiSelect
                            disabled={disabled}
                            onChange={this.handleWebspaceChange}
                            values={this.selectedWebspaces}
                        >
                            {webspaceStore.allWebspaces.map((webspace) => (
                                <MultiSelect.Option key={webspace.key} value={webspace.key}>
                                    {webspace.name}
                                </MultiSelect.Option>
                            ))}
                        </MultiSelect>
                    </div>
                    <div className={permissionsStyle.matrixContainer}>
                        {this.selectedWebspaces.map((webspace, matrixIndex) => {
                            return (
                                <PermissionMatrix
                                    contextPermissions={value}
                                    disabled={disabled}
                                    key={matrixIndex}
                                    onChange={this.handleChange}
                                    securityContexts={this.getWebspaceSecurityContexts(webspace)}
                                    subTitle={webspace}
                                />
                            );
                        })}
                    </div>
                </Fragment>
            );
        },

        renderMatrixes(): Array<ReactNode> {
            const {disabled, value} = this.props;

            return Object.keys(this.securityContextGroups).sort().map((securityContextGroupKey, matrixIndex) => {
                // ignore webspace group here
                if (this.webspaceSecurityContextGroupKey
                    && this.webspaceSecurityContextGroupKey === securityContextGroupKey
                ) {
                    return null;
                }

                const securityContexts = this.securityContextGroups[securityContextGroupKey];

                return (
                    <PermissionMatrix
                        contextPermissions={value}
                        disabled={disabled}
                        key={matrixIndex}
                        onChange={this.handleChange}
                        securityContexts={securityContexts}
                        title={securityContextGroupKey}
                    />
                );
            });
        },
    },
});

decorate(PermissionsContainer, {
    securityContextGroups: observable,
    selectedWebspaces: computed,
    system: computed,
    webspaceContextPermissionPrefix: computed,
    webspaceSecurityContextGroupKey: computed,
});

export default PermissionsContainer;
