import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {SingleSelect} from 'sulu-admin-bundle/components';
import {webspaceStore} from 'sulu-page-bundle/stores';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Webspace} from 'sulu-page-bundle/stores/webspaceStore/types';

type Self = {
    get webspace(): Webspace,
    handleChange: (value: string) => void,
};

export default extendable(function CustomUrlsLocaleSelect({disabled, value}: FieldTypeProps<string>, self: Self) {
    return (
        <SingleSelect
            disabled={!!disabled}
            onChange={self.handleChange}
            value={value}
        >
            {self.webspace.allLocalizations.map(({localization}) => (
                <SingleSelect.Option key={localization} value={localization}>
                    {localization}
                </SingleSelect.Option>
            ))}
        </SingleSelect>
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
        get webspace(): Webspace {
            const {formInspector} = this.props;

            return webspaceStore.getWebspace(formInspector.options.webspace);
        },
    },
});
