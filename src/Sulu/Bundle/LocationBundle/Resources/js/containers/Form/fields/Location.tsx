import React from 'react';
import {computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import userStore from 'sulu-admin-bundle/stores/userStore';
import LocationComponent from '../../../containers/Location';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Location as LocationValue} from '../../../types';
import type {IObservableValue} from 'mobx';

interface LocationSelf {
    handleChange: (value?: LocationValue | null | undefined) => void,
    readonly locale: IObservableValue<string>,
}

const Location = extendable(function Location(
    props: FieldTypeProps<LocationValue | null | undefined>,
    self: LocationSelf
) {
    const {
        disabled,
        value,
    } = props;

    return (
        <LocationComponent
            disabled={!!disabled}
            locale={self.locale.get()}
            onChange={self.handleChange}
            value={value}
        />
    );
}, {
    setup(self) {
        self.handleChange = (value?: LocationValue | null | undefined) => {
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

decorate(Location, {
    locale: computed,
});

export default Location;
