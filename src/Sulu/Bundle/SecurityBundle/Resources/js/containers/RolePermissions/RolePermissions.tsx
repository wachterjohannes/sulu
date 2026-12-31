import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Loader} from 'sulu-admin-bundle/components';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import securityContextStore from '../../stores/securityContextStore';
import SystemRolePermissions from './SystemRolePermissions';
import type {ReactNode} from 'react';
import type {Role} from '../../types';
import type {RolePermissions as RolePermissionsType} from './types';

type Props = {
    disabled: boolean,
    onChange: (value: RolePermissionsType) => void,
    permissionCheck?: boolean | null | undefined,
    resourceKey: string,
    system?: string | null | undefined,
    value: RolePermissionsType,
    webspaceKey?: string | null | undefined,
};

type Self = {
    roles: Array<Role> | null | undefined,
    handleChange: (newSystemValue: RolePermissionsType, system: string) => void,
};

const RolePermissionsContainer = extendable(function RolePermissions({
    disabled,
    permissionCheck,
    resourceKey,
    system,
    value,
    webspaceKey,
}: Props, self: Self): ReactNode {
    const {roles} = self;
    if (!roles) {
        return <Loader />;
    }

    const systems = permissionCheck && system
        ? [RolePermissionsContainer.suluSecuritySystem, system]
        : !permissionCheck && system
            ? [RolePermissionsContainer.suluSecuritySystem]
            : securityContextStore.getSystems();

    return systems.reduce((systemMatrices: Array<ReactNode>, system) => {
        const actions = securityContextStore.getAvailableActions(resourceKey, system);
        const systemRoles = roles.filter((role) => role.system === system);

        if (systemRoles.length === 0 || actions.length === 0) {
            return systemMatrices;
        }

        const systemValues = Object.keys(value).reduce((systemValues, roleId) => {
            if (!systemRoles.some((systemRole) => systemRole.id.toString() == roleId)) {
                return systemValues;
            }

            systemValues[roleId] = value[roleId];

            return systemValues;
        }, {});

        systemMatrices.push(
            <SystemRolePermissions
                actions={actions}
                disabled={disabled}
                key={system}
                onChange={self.handleChange}
                resourceKey={resourceKey}
                roles={systemRoles}
                system={system}
                values={systemValues}
                webspaceKey={webspaceKey}
            />
        );

        return systemMatrices;
    }, []);
}, {
    defaultProps: {
        disabled: false,
    },
    statics: {
        suluSecuritySystem: '' as string,
    },
    setup(self) {
        self.handleChange = (newSystemValue, system) => {
            const {roles} = self;

            if (!roles) {
                return;
            }

            const {onChange, value} = self.props;
            const systemRoles = roles.filter((role) => role.system === system);
            onChange({
                ...Object.keys(value).reduce((values, roleId) => {
                    if (systemRoles.some((systemRole) => systemRole.id.toString() == roleId)) {
                        return values;
                    }

                    values[roleId] = value[roleId];

                    return values;
                }, {}),
                ...newSystemValue,
            });
        };
    },
    methods: {
        roles: undefined,

        componentDidMount: action(function(this: Self & {props: Props}) {
            ResourceRequester.get('roles', {'include-anonymous': true}).then(action((response) => {
                this.roles = response._embedded.roles;
            }));
        }),
    },
});

decorate(RolePermissionsContainer, {
    roles: observable,
});

export default RolePermissionsContainer;
