import React from 'react';
import RoleAssignmentsContainer from '../../RoleAssignments';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

type Props = FieldTypeProps<Array<Record<string, any>> | null | undefined>;

export default class RoleAssignments extends React.Component<Props> {
    handleChange = (value: Array<Record<string, any>>) => {
        const {onChange, onFinish} = this.props;
        onChange(value);
        onFinish();
    };

    render() {
        const {disabled, value} = this.props;

        return (
            <RoleAssignmentsContainer disabled={!!disabled} onChange={this.handleChange} value={value ? value : []} />
        );
    }
}
