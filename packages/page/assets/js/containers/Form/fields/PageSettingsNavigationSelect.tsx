import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MultiSelect} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import webspaceStore from '../../../stores/webspaceStore';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Webspace} from '../../../stores/webspaceStore/types';

type Self = {
    get webspace(): Webspace,
    handleChange: (value: Array<string | number>) => void,
};

export default extendable(function PageSettingsNavigationSelect({
    disabled,
    value,
}: FieldTypeProps<Array<string | number>>, self: Self) {
    return (
        <MultiSelect
            allSelectedText={translate('sulu_page.all_navigations')}
            disabled={!!disabled}
            noneSelectedText={translate('sulu_page.no_navigation')}
            onChange={self.handleChange}
            values={value || []}
        >
            {self.webspace.navigations.map(({key, title}) => (
                <MultiSelect.Option key={key} value={key}>
                    {title}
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
