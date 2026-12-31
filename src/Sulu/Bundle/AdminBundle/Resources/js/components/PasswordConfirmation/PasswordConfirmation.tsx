import React from 'react';
import {action, autorun, computed, decorate, observable} from 'mobx';
import debounce from 'debounce';
import {extendable} from '../../compat/extendable';
import Input from '../Input';
import Grid from '../Grid';
import passwordConfirmationStyles from './passwordConfirmation.scss';

type Props = {
    disabled: boolean,
    onChange: (value?: string | null | undefined) => void,
    valid: boolean,
};

const LOCK_ICON = 'su-lock';
const INPUT_TYPE = 'password';

interface PasswordConfirmationSelf {
    disposer: () => void,
    firstValue: string | null | undefined,
    handleChange: () => void,
    handleChangeDebounced: debounce.DebouncedFunction<(valid: any) => void>,
    handleFirstChange: (value?: string | null | undefined) => void,
    handleSecondChange: (value?: string | null | undefined) => void,
    passwordsMatch: boolean,
    props: Props,
    secondValue: string | null | undefined,
    setValidFlag: (valid: boolean) => void,
    valid: boolean,
}

const PasswordConfirmation = extendable(function PasswordConfirmation(
    {disabled}: Props,
    self: PasswordConfirmationSelf
) {
    return (
        <Grid className={passwordConfirmationStyles.grid}>
            <Grid.Item colSpan={6}>
                <Input
                    autocomplete="new-password"
                    disabled={disabled}
                    icon={LOCK_ICON}
                    onChange={self.handleFirstChange}
                    type={INPUT_TYPE}
                    valid={self.valid}
                    value={self.firstValue}
                />
            </Grid.Item>
            <Grid.Item className={passwordConfirmationStyles.item} colSpan={6}>
                <Input
                    autocomplete="new-password"
                    disabled={disabled}
                    icon={LOCK_ICON}
                    onChange={self.handleSecondChange}
                    type={INPUT_TYPE}
                    valid={self.valid}
                    value={self.secondValue}
                />
            </Grid.Item>
        </Grid>
    );
}, {
    defaultProps: {
        disabled: false,
        valid: true,
    },
    methods: {
        componentDidMount() {
            this.disposer = autorun(this.handleChange);
        },

        componentWillUnmount() {
            this.disposer();
        },

        get passwordsMatch(): boolean {
            return this.firstValue === this.secondValue;
        },
    },
    setup(self) {
        self.firstValue = '';
        self.secondValue = '';

        self.valid = true;

        self.setValidFlag = action((valid: boolean) => {
            self.valid = valid;
        });

        self.handleFirstChange = action((value?: string | null | undefined) => {
            self.firstValue = value;
        });

        self.handleSecondChange = action((value?: string | null | undefined) => {
            self.secondValue = value;
        });

        self.handleChange = () => {
            const {
                firstValue,
                secondValue,
                passwordsMatch,
                props: {
                    valid,
                },
            } = self;

            self.handleChangeDebounced(valid && ((!firstValue || !secondValue) || passwordsMatch));
        };

        self.handleChangeDebounced = debounce((valid) => {
            self.setValidFlag(valid);

            if (self.firstValue && self.passwordsMatch) {
                self.props.onChange(self.firstValue);
            }
        }, 500);
    },
});

decorate(PasswordConfirmation, {
    firstValue: observable,
    secondValue: observable,
    valid: observable,
    passwordsMatch: computed,
});

export default PasswordConfirmation;
