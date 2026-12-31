import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MultiSelect} from 'sulu-admin-bundle/components';
import {webspaceStore} from 'sulu-page-bundle/stores';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Webspace} from 'sulu-page-bundle/stores/webspaceStore/types';

type Self = {
    get webspace(): Webspace,
    handleChange: (value: Array<string>) => void,
};

export default extendable(function AnalyticsDomainSelect({disabled, value}: FieldTypeProps<Array<string>>, self: Self) {
    return (
        <MultiSelect
            disabled={!!disabled}
            onChange={self.handleChange}
            values={value || []}
        >
            {self.webspace.urls.map(({url}) => (
                <MultiSelect.Option key={url} value={url}>
                    {url}
                </MultiSelect.Option>
            ))}
        </MultiSelect>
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
