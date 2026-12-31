import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import EditableCustomUrlPart from './EditableCustomUrlPart';
import customUrlStyles from './customUrl.scss';

type Props = {
    baseDomain: string,
    onBlur?: () => void,
    onChange: (value: Array<string | null | undefined>) => void,
    value: Array<string | null | undefined>,
};

const PLACEHOLDER = '*';

interface CustomUrlSelf {
    handleChange: (value: string | null | undefined, index: number) => void,
}

export default extendable(function CustomUrl(props: Props, self: CustomUrlSelf) {
    const {baseDomain, onBlur, value} = props;

    return (
        <div className={customUrlStyles.customUrl}>
            {baseDomain.split(PLACEHOLDER).map((baseDomainPart, index) => (
                <Fragment key={index}>
                    {index !== 0 &&
                        <EditableCustomUrlPart
                            index={index - 1}
                            onBlur={onBlur}
                            onChange={self.handleChange}
                            value={index <= value.length ? value[index - 1] : undefined}
                        />
                    }
                    {baseDomainPart && <span>{baseDomainPart}</span>}
                </Fragment>
            ))}
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value: string | null | undefined, index: number) => {
            const {onChange} = self.props;

            const newValue = [...self.props.value];
            newValue[index] = value;

            onChange(newValue);
        };
    },
});
