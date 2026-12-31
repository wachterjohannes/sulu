import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ResourceMultiSelect} from 'sulu-admin-bundle/containers';
import {Grid} from 'sulu-admin-bundle/components';
import {localizationStore} from 'sulu-admin-bundle/stores';
import RoleAssignment from './RoleAssignment';
import roleAssignmentsStyle from './roleAssignments.scss';

type Props = {
    disabled: boolean,
    onChange: (value: Array<Record<string, any>>) => void,
    value: Array<Record<string, any>>,
};

type Self = {
    get selectedRoles(): Array<number>,
    handleRoleChange: (newRoleIds: Array<number>, newRoles?: Array<Record<string, any>>) => void,
    handleRoleAssignmentChange: (newRoleAssignment: Record<string, any>) => void,
};

const RoleAssignments = extendable(function RoleAssignments({disabled, value}: Props, self: Self) {
    return (
        <Grid>
            <Grid.Item colSpan={6}>
                <ResourceMultiSelect
                    disabled={disabled}
                    displayProperty="name"
                    onChange={self.handleRoleChange}
                    requestParameters={{sortBy: 'name'}}
                    resourceKey="roles"
                    values={self.selectedRoles}
                />
            </Grid.Item>
            {self.selectedRoles.length > 0 &&
                <Grid.Item colSpan={12}>
                    <table className={roleAssignmentsStyle.roleAssignments}>
                        <tbody>
                            {value.map((userRole, key) => {
                                return (
                                    <RoleAssignment
                                        disabled={disabled}
                                        key={key}
                                        localizations={localizationStore.localizations}
                                        onChange={self.handleRoleAssignmentChange}
                                        value={userRole}
                                    />
                                );
                            })}
                        </tbody>
                    </table>
                </Grid.Item>
            }
        </Grid>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleRoleChange = (newRoleIds, newRoles = []) => {
            const newValue: Array<Record<string, any>> = [];

            for (const currentUserRole of self.props.value) {
                if (!newRoleIds.includes(currentUserRole.role.id)) {
                    continue;
                }

                newValue.push(currentUserRole);
            }

            const rolesToAdd = newRoles.filter((newSelectedRole) => {
                return !self.selectedRoles.includes(newSelectedRole.id);
            });
            for (const role of rolesToAdd) {
                newValue.push({
                    locales: [],
                    role,
                });
            }

            self.props.onChange(newValue);
        };

        self.handleRoleAssignmentChange = (newRoleAssignment) => {
            const newValue: Array<Record<string, any>> = [];

            for (const currentUserRole of self.props.value) {
                if (currentUserRole.role.id === newRoleAssignment.role.id) {
                    newValue.push(newRoleAssignment);

                    continue;
                }

                newValue.push(currentUserRole);
            }

            self.props.onChange(newValue);
        };
    },
    methods: {
        get selectedRoles(): Array<number> {
            const selectedRoles: Array<number> = [];
            for (const currentUserRole of this.props.value) {
                selectedRoles.push(currentUserRole.role.id);
            }

            return selectedRoles.sort();
        },
    },
});

decorate(RoleAssignments, {
    selectedRoles: computed,
});

export default RoleAssignments;
