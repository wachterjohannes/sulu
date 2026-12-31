import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ResourceLocatorHistory} from 'sulu-route-bundle/containers';
import CustomUrlComponent from '../../../components/CustomUrl';
import customUrlStyles from './customUrl.scss';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

type Self = {
    handleChange: (value: Array<string | null | undefined>) => void,
    handleBlur: () => void,
};

export default extendable(function CustomUrl(
    {formInspector, value}: FieldTypeProps<Array<string | null | undefined>>,
    self: Self
) {
    const baseDomain = formInspector.getValueByPath('/baseDomain');

    if (typeof baseDomain !== 'string') {
        throw new Error('The baseDomain should be a string. This should not happen and is likely a bug.');
    }

    return (
        <div className={customUrlStyles.customUrlContainer}>
            <div className={customUrlStyles.customUrl}>
                <CustomUrlComponent
                    baseDomain={baseDomain}
                    onBlur={self.handleBlur}
                    onChange={self.handleChange}
                    value={value || []}
                />
            </div>
            {formInspector.id &&
                <div className={customUrlStyles.resourceLocatorHistory}>
                    { formInspector.id
                        ? <ResourceLocatorHistory
                            options={{webspace: formInspector.options.webspace, id: formInspector.id}}
                            resourceKey="custom_url_routes"
                        /> : null
                    }
                </div>
            }
        </div>
    );
}, {
    setup(self) {
        self.handleChange = (value) => {
            const {onChange} = self.props;

            onChange(value);
        };

        self.handleBlur = () => {
            const {onFinish} = self.props;

            onFinish();
        };
    },
});
