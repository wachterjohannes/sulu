import React from 'react';
import {computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import Input from 'sulu-admin-bundle/components/Input';
import resourceLocatorStyles from './resourceLocator.scss';
import type {IObservableValue} from 'mobx';

type Props = {
    disabled: boolean,
    id?: string,
    locale: IObservableValue<string>,
    mode: string,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    value: string | null | undefined,
};

const replacerMap = new Map([
    // remove dash before slash
    [/[-]+\//g, '/'],
    // remove dash after slash
    [/\/[-]+/g, '/'],
    // delete dash at the beginning
    [/^([-])/g, ''],
    // replace multiple slashes
    [/([/]+)/g, '/'],
    // replace spaces with dashes
    [/ /g, '-'],
    // replace multiple dash with one
    [/([-]+)/g, '-'],
    // remove special characters
    [/[^a-z0-9-_/]/g, ''],
]);

interface ResourceLocatorSelf {
    fixed: string,
    splitLeafValue(): void,
    get changeableValue(): string | undefined,
    handleChange: (value?: string | null | undefined) => void,
    handleBlur: () => void,
}

const ResourceLocator = extendable(function ResourceLocator(props: Props, self: ResourceLocatorSelf) {
    const {disabled, id} = props;

    return (
        <div className={resourceLocatorStyles.resourceLocator}>
            <span className={resourceLocatorStyles.fixed}>{self.fixed}</span>
            <Input
                disabled={disabled}
                id={id}
                onBlur={self.handleBlur}
                onChange={self.handleChange}
                value={self.changeableValue}
            />
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            const {mode, onChange, locale} = self.props;

            if (value) {
                try {
                    value = value.toLocaleLowerCase(locale.get());
                } catch (e) {
                    // fallback to toLowerCase if toLocaleLowerCase fails because given locale is
                    // not a valid BCP 47 code
                    value = value.toLowerCase();
                }

                if (mode === 'tree_leaf_edit') {
                    value = value.replace(/\//g, '-');
                }

                replacerMap.forEach((replaceValue, key) => {
                    if (value){
                        value = value.replace(key, replaceValue);
                    }
                });
            }

            onChange(value ? self.fixed + value : undefined);
        };

        self.handleBlur = () => {
            const {onBlur, onChange, value} = self.props;

            if (value) {
                const newValue = value.replace(/([-])$/g, '');

                if (newValue !== value) {
                    onChange(newValue);
                }
            }

            if (onBlur) {
                onBlur();
            }
        };

        self.splitLeafValue();
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            if (this.props.value !== prevProps.value) {
                this.splitLeafValue();
            }
        },

        fixed: '/',

        splitLeafValue() {
            const {value, mode} = this.props;

            if (mode === 'tree_leaf_edit' && value) {
                const parts = value.split('/');
                parts.pop();
                this.fixed = parts.join('/') + '/';
            }
        },

        get changeableValue(): string | undefined {
            const {value} = this.props;
            if (!value) {
                return undefined;
            }

            return value.substring(this.fixed.length);
        },
    },
});

decorate(ResourceLocator, {
    fixed: observable,
    changeableValue: computed,
});

export default ResourceLocator;
