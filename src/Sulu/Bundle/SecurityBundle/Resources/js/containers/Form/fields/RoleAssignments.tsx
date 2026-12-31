import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import RoleAssignmentsContainer from '../../RoleAssignments';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

type Props = FieldTypeProps<Array<Record<string, any>> | null | undefined>;

type Self = {
    handleChange: (value: Array<Record<string, any>>) => void,
};

export default extendable(function RoleAssignments({disabled, value}: Props, self: Self) {
    return (
        <RoleAssignmentsContainer disabled={!!disabled} onChange={self.handleChange} value={value ? value : []} />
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
});
