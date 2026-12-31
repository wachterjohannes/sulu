import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MultiSelect} from 'sulu-admin-bundle/components';
import classNames from 'classnames';
import roleAssignmentStyle from './roleAssignment.scss';
import type {Localization} from 'sulu-admin-bundle/stores';

type Props = {
    disabled: boolean,
    localizations: Array<Localization>,
    onChange: (value: Record<string, any>) => void,
    value: Record<string, any>,
};

type Self = {
    handleChange: (newLocalizations: Array<string>) => void,
};

export default extendable(function RoleAssignment({disabled, localizations, value}: Props, self: Self) {
    const roleAssignmentClass = classNames(
        roleAssignmentStyle.roleAssignment,
        {
            [roleAssignmentStyle.disabled]: disabled,
        }
    );

    return (
        <tr className={roleAssignmentClass}>
            <td>{value.role.name}</td>
            <td>{value.role.system}</td>
            <td className={roleAssignmentStyle.locale}>
                <MultiSelect
                    disabled={disabled}
                    onChange={self.handleChange}
                    values={value.locales}
                >
                    {localizations.map((localization, index) => (
                        <MultiSelect.Option key={index} value={localization.locale}>
                            {localization.locale}
                        </MultiSelect.Option>
                    ))}
                </MultiSelect>
            </td>
        </tr>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleChange = (newLocalizations) => {
            const newValue = {...self.props.value};
            newValue.locales = newLocalizations;

            self.props.onChange(newValue);
        };
    },
});
