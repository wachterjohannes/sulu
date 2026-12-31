import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {webspaceStore} from 'sulu-page-bundle/stores';
import RolePermissionsContainer from '../../RolePermissions';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Webspace} from 'sulu-page-bundle/stores/webspaceStore/types';
import type {RolePermissions as RolePermissionsType} from '../../RolePermissions/types';

type Self = {
    get webspace(): Webspace | undefined,
    get webspaceKey(): string | undefined,
    get webspaceSecurity(): Partial<NonNullable<Webspace['security']>>,
    get permissionCheck(): boolean | undefined,
    get system(): string | undefined,
    handleChange: (value: RolePermissionsType) => void,
};

export default extendable(function RolePermissions({
    disabled,
    formInspector,
    value,
}: FieldTypeProps<RolePermissionsType>, self: Self) {
    if (!formInspector.options.resourceKey) {
        throw new Error('The "resourceKey" must be available in order to load the available permissions!');
    }

    return (
        <RolePermissionsContainer
            disabled={disabled || undefined}
            onChange={self.handleChange}
            permissionCheck={self.permissionCheck}
            resourceKey={formInspector.options.resourceKey}
            system={self.system}
            value={value ? value : {}}
            webspaceKey={self.webspaceKey}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };
    },
    methods: {
        get webspace(): Webspace | undefined {
            const {
                formInspector: {
                    options: {
                        webspace,
                    },
                },
            } = this.props;

            if (!webspace || !webspaceStore.hasWebspace(webspace)) {
                return undefined;
            }

            return webspaceStore.getWebspace(webspace);
        },

        get webspaceKey(): string | undefined {
            return this.webspace?.key;
        },

        get webspaceSecurity(): Self['webspaceSecurity'] {
            return this.webspace?.security || {};
        },

        get permissionCheck(): boolean | undefined {
            return this.webspaceSecurity.permissionCheck;
        },

        get system(): string | undefined {
            return this.webspaceSecurity.system;
        },
    },
});
