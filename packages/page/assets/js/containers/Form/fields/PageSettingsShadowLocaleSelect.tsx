import React from 'react';
import {isArrayLike, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {SingleSelect} from 'sulu-admin-bundle/components';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

type Self = {
    handleChange: (value: string) => void,
};

export default extendable(function PageSettingsShadowLocaleSelect({
    disabled,
    formInspector,
    value,
}: FieldTypeProps<string>, self: Self) {
    const contentLocales = toJS(formInspector.getValueByPath('/contentLocales'));
    const locale = formInspector.locale;

    if (!isArrayLike(contentLocales)) {
        throw new Error('The "contentLocales" should be an array!');
    }

    const filteredContentLocales = contentLocales.filter(
        (contentLocale) => locale && contentLocale !== locale.get()
    );

    return (
        <SingleSelect disabled={!!disabled} onChange={self.handleChange} value={value}>
            {filteredContentLocales.length > 0 && filteredContentLocales.map((contentLocale) => {
                if (typeof contentLocale !== 'string') {
                    throw new Error('All entries in the "contentLocales" array must be strings!');
                }

                return (
                    <SingleSelect.Option
                        key={contentLocale}
                        value={contentLocale}
                    >
                        {contentLocale}
                    </SingleSelect.Option>
                );
            })}
        </SingleSelect>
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
