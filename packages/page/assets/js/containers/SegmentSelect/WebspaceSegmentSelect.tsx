import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {SingleSelect} from 'sulu-admin-bundle/components';
import fieldStyles from 'sulu-admin-bundle/components/Form/field.scss';
import {translate} from 'sulu-admin-bundle/utils';
import webspaceSegmentSelectStyles from './webspaceSegmentSelect.scss';
import type {Webspace} from '../../stores/webspaceStore/types';

type Props = {
    disabled: boolean,
    onChange: (webspaceKey: string, segment?: string | null | undefined) => void,
    value: string | null | undefined,
    webspace: Webspace,
    webspaceNameVisible: boolean,
};

type Self = {
    handleSelectChange: (value?: string | null | undefined) => void,
};

export default extendable(function WebspaceSegmentSelect({
    disabled,
    value,
    webspace,
    webspaceNameVisible,
}: Props, self: Self) {
    return (
        <div className={webspaceSegmentSelectStyles.webspaceSection}>
            <label className={fieldStyles.label}>
                {webspaceNameVisible && webspace.name + ' - '}{translate('sulu_admin.segment')}
            </label>

            <SingleSelect
                disabled={!!disabled}
                onChange={self.handleSelectChange}
                value={value}
            >
                <SingleSelect.Option>
                    {translate('sulu_admin.none_selected')}
                </SingleSelect.Option>
                {webspace.segments.map(({key, title}) => (
                    <SingleSelect.Option key={key} value={key}>
                        {title}
                    </SingleSelect.Option>
                ))}
            </SingleSelect>
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleSelectChange = (value) => {
            const {onChange, webspace} = self.props;

            onChange(webspace.key, value);
        };
    },
});
