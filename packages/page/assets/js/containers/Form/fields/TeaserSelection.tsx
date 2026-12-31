import React from 'react';
import {computed, decorate, isArrayLike, observable} from 'mobx';
import jsonpointer from 'json-pointer';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {userStore} from 'sulu-admin-bundle/stores';
import TeaserSelectionComponent, {teaserProviderRegistry} from '../../TeaserSelection';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {IObservableValue} from 'mobx';
import type {TeaserItem, TeaserSelectionValue} from '../../TeaserSelection/types';

type Self = {
    get locale(): IObservableValue<string>,
    handleItemClick: (itemId: string | number, item?: TeaserItem | null | undefined) => void,
    handleTeaserSelectionChange: (value: TeaserSelectionValue) => void,
};

const TeaserSelection = extendable(function TeaserSelection(props: FieldTypeProps<TeaserSelectionValue>, self: Self) {
    const {disabled, schemaOptions = {}, value} = props;

    const {
        present_as: {
            value: presentAs = [],
        } = {},
    } = schemaOptions;

    if (!isArrayLike(presentAs)) {
        throw new Error(
            'The "present_as" schemaOption must be an array, but received ' + typeof presentAs + '!'
        );
    }

    // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
    const presentations = presentAs.map((presentation) => {
        const {name, title} = presentation;

        if (!name) {
            throw new Error('Every presentation in the "present_as" schema Option must contain a name');
        }

        if (!title) {
            throw new Error('Every presentation in the "present_as" schema Option must contain a title');
        }

        return {
            label: title.toString(),
            value: name.toString(),
        };
    });

    return (
        <TeaserSelectionComponent
            disabled={disabled === null ? undefined : disabled}
            locale={self.locale}
            onChange={self.handleTeaserSelectionChange}
            onItemClick={self.handleItemClick}
            presentations={presentations.length > 0 ? presentations : undefined}
            value={value === null ? undefined : value}
        />
    );
}, {
    setup(self) {
        self.handleItemClick = (itemId, item) => {
            if (!item) {
                return;
            }

            const {router} = self.props;

            const {resultToView, view} = teaserProviderRegistry.get(item.type);

            if (!router || !resultToView || !view) {
                return;
            }

            router.navigate(
                view,
                Object.keys(resultToView).reduce((parameters, resultPath) => {
                    parameters[resultToView[resultPath]] = jsonpointer.get(item, '/' + resultPath);
                    return parameters;
                }, {})
            );
        };

        self.handleTeaserSelectionChange = (value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };
    },
    methods: {
        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
        },
    },
});

decorate(TeaserSelection, {
    locale: computed,
});

export default TeaserSelection;
