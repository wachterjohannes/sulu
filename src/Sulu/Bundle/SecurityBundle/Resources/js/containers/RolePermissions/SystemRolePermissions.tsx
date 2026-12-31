import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Heading, Matrix, Toggler} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import securityContextStore from '../../stores/securityContextStore';
import {getActionIcon} from '../../utils/Permission';
import systemRolePermissionsStyles from './systemRolePermissions.scss';
import type {ReactNode} from 'react';
import type {Role} from '../../types';
import type {RolePermissions} from './types';

type Props = {
    actions: Array<string>,
    disabled: boolean,
    onChange: (value: RolePermissions, system: string) => void,
    resourceKey: string,
    roles: Array<Role>,
    system: string,
    values: RolePermissions,
    webspaceKey?: string | null | undefined,
};

type Self = {
    active: boolean,
    handleChange: (values: RolePermissions) => void,
    handleActiveChange: (active: boolean) => void,
    get defaultValue(): RolePermissions,
    get hasValues(): boolean,
};

const SystemPermissions = extendable(function SystemRolePermissions(
    {actions, disabled, roles, system, values}: Props,
    self: Self
): ReactNode {
    return (
        <div className={systemRolePermissionsStyles.systemRolePermissions}>
            <Heading label={translate('sulu_security.system_permission_heading', {system})}>
                <Toggler checked={self.active} onChange={self.handleActiveChange} />
            </Heading>
            {self.active &&
                <Matrix
                    className={systemRolePermissionsStyles.matrix}
                    disabled={disabled}
                    onChange={self.handleChange}
                    values={self.hasValues ? values : self.defaultValue}
                >
                    {roles.map((role) => (
                        <Matrix.Row key={role.id} name={role.id.toString()} title={role.name}>
                            {actions.map((action) => (
                                <Matrix.Item icon={getActionIcon(action)} key={action} name={action} />
                            ))}
                        </Matrix.Row>
                    ))}
                </Matrix>
            }
        </div>
    );
}, {
    statics: {
        webspacePlaceholder: '#webspace#',
    },
    setup(self) {
        self.handleChange = (values) => {
            const {onChange, system} = self.props;
            onChange(values, system);
        };

        self.handleActiveChange = action((active) => {
            self.active = active;

            if (!self.active) {
                const {onChange, system} = self.props;
                onChange({}, system);
            }
        });
    },
    methods: {
        active: false,

        componentDidMount: action(function(this: Self & {props: Props}) {
            this.active = this.hasValues;
        }),

        get defaultValue(): RolePermissions {
            const {resourceKey, roles, webspaceKey} = this.props;

            if (!roles) {
                return {};
            }

            const securityContext = securityContextStore
                .getSecurityContextByResourceKey(resourceKey)
                ?.replace(
                    SystemPermissions.webspacePlaceholder,
                    webspaceKey || SystemPermissions.webspacePlaceholder
                );

            return roles.reduce((value, role) => {
                const rolePermission = role.permissions.find((permission) => permission.context === securityContext);
                value[role.id] = securityContextStore.getAvailableActions(resourceKey, role.system)
                    .reduce((actionValue, action) => {
                        actionValue[action] = rolePermission ? rolePermission.permissions[action] : false;

                        return actionValue;
                    }, {});

                return value;
            }, {});
        },

        get hasValues(): boolean {
            const {values} = this.props;

            return Object.keys(values).length > 0;
        },
    },
});

decorate(SystemPermissions, {
    active: observable,
    defaultValue: computed,
});

export default SystemPermissions;
