import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import PermissionsContainer from '../../Permissions';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {ContextPermission} from '../../Permissions';

type Props = FieldTypeProps<Array<ContextPermission> | null | undefined>;

type Self = {
    get system(): string | null | undefined,
    handleChange: (value: Array<ContextPermission>) => void,
};

export default extendable(function Permissions({disabled, value}: Props, self: Self) {
    if (!self.system) {
        return null;
    }

    return (
        <PermissionsContainer
            disabled={!!disabled}
            onChange={self.handleChange}
            system={self.system}
            value={value ? value : []}
        />
    );
}, {
    setup(self) {
        self.handleChange = (value) => {
            const {onChange, onFinish} = self.props;
            onChange(value);
            onFinish();
        };
    },
    methods: {
        get system(): string | null | undefined {
            const {formInspector} = this.props;
            const system = formInspector.getValueByPath('/system');

            if (!system || typeof system !== 'string') {
                return null;
            }

            return system;
        },
    },
});
