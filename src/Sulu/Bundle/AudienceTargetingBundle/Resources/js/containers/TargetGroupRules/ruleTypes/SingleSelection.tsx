import React from 'react';
import {observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {SingleSelection as SingleSelectionComponent} from 'sulu-admin-bundle/containers';
import userStore from 'sulu-admin-bundle/stores/userStore';
import type {RuleTypeProps} from '../types';

type Self = {
    handleChange: (id?: string | null | undefined | number) => void,
};

export default extendable(function SingleSelection(props: RuleTypeProps, self: Self) {
    const {
        options: {
            adapter,
            displayProperties,
            emptyText,
            icon,
            name,
            overlayTitle,
            resourceKey,
        },
        value,
    } = props;

    return (
        <SingleSelectionComponent
            adapter={adapter}
            displayProperties={displayProperties}
            emptyText={emptyText}
            icon={icon}
            listKey={resourceKey}
            locale={observable.box(userStore.contentLocale)}
            onChange={self.handleChange}
            overlayTitle={overlayTitle}
            resourceKey={resourceKey}
            value={value[name]}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (id) => {
            const {
                onChange,
                options: {
                    name,
                },
            } = self.props;

            onChange({[name]: id});
        };
    },
});
