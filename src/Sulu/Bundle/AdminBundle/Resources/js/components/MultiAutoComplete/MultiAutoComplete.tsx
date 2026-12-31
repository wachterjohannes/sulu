import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import debounce from 'debounce';
import Mousetrap from 'mousetrap';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Loader from '../Loader';
import AutoCompletePopover from '../AutoCompletePopover';
import Chip from '../Chip';
import multiAutoCompleteStyles from './multiAutoComplete.scss';
import type {SyntheticEvent} from 'react';

type Props = {
    allowAdd: boolean,
    disabled: boolean,
    displayProperty: string,
    id?: string,
    idProperty: string,
    inputRef?: (ref?: HTMLInputElement | null | undefined) => void,
    loading: boolean,
    onChange: (value: Array<Record<string, any>>) => void,
    onFinish?: () => void,
    onSearch: (query: string) => void,
    searchProperties: Array<string>,
    suggestions: Array<Record<string, any>>,
    value: Array<Record<string, any>>,
};

const DEBOUNCE_TIME = 300;

interface MultiAutoCompleteSelf {
    debouncedSearch: ((query: string) => void) & {clear: () => void},
    displaySuggestions: boolean,
    handleBackspace: () => boolean | void,
    handleDelete: (deletedValue: Record<string, any>) => void,
    handleEnterAndComma: () => boolean,
    handleInputBlur: () => void,
    handleInputChange: (event: SyntheticEvent<HTMLInputElement>) => void,
    handleInputFocus: () => void,
    handlePopoverClose: () => void,
    handleSelect: (newValue: Record<string, any>) => void,
    inputContainerRef: HTMLElement | undefined,
    inputRef: HTMLInputElement | undefined,
    inputValue: string,
    readonly popoverMinWidth: number,
    search: (query: string) => void,
    setInputContainerRef: (ref?: HTMLElement | null | undefined) => void,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
}

const MultiAutoComplete = extendable(function MultiAutoComplete(
    {disabled, displayProperty, id, idProperty, loading, searchProperties, suggestions, value}: Props,
    self: MultiAutoCompleteSelf
) {
    const multiAutoCompleteClass = classNames(
        multiAutoCompleteStyles.multiAutoComplete,
        {
            [multiAutoCompleteStyles.disabled]: disabled,
        }
    );

    const inputClass = classNames(
        multiAutoCompleteStyles.input,
        'mousetrap' // required to allow mousetrap to catch key binding within input
    );

    return (
        <>
            <div className={multiAutoCompleteClass} ref={self.setInputContainerRef}>
                <div className={multiAutoCompleteStyles.icon}>
                    {loading
                        ? <Loader size={16} />
                        : <Icon name="su-search" />
                    }
                </div>
                <div className={multiAutoCompleteStyles.items}>
                    {value.map((item) => (
                        <span className={multiAutoCompleteStyles.chip} key={item[idProperty]}>
                            <Chip
                                disabled={disabled}
                                onDelete={self.handleDelete}
                                value={item}
                            >
                                {item[displayProperty]}
                            </Chip>
                        </span>
                    ))}
                    <input
                        className={inputClass}
                        disabled={disabled}
                        id={id}
                        onBlur={self.handleInputBlur}
                        onChange={self.handleInputChange}
                        onFocus={self.handleInputFocus}
                        ref={self.setInputRef}
                        value={self.inputValue}
                    />
                </div>
            </div>
            <AutoCompletePopover
                anchorElement={self.inputContainerRef}
                idProperty={idProperty}
                minWidth={self.popoverMinWidth}
                onClose={self.handlePopoverClose}
                onSelect={self.handleSelect}
                open={!disabled && self.displaySuggestions && suggestions.length > 0}
                query={self.inputValue}
                searchProperties={searchProperties}
                suggestions={suggestions}
            />
        </>
    );
}, {
    defaultProps: {
        allowAdd: false,
        disabled: false,
        idProperty: 'id',
        loading: false,
    },
    setup(self) {
        self.setInputContainerRef = action((ref) => {
            if (ref) {
                self.inputContainerRef = ref;
            }
        });

        self.setInputRef = action((ref) => {
            self.props.inputRef?.(ref);

            if (ref) {
                self.inputRef = ref;
            }
        });

        self.handleDelete = (deletedValue) => {
            const {onChange, onFinish, value} = self.props;
            onChange(value.filter((item) => item != deletedValue));

            // reload suggestion list as deleted item should not be excluded from suggestions anymore
            self.debouncedSearch(self.inputValue);

            onFinish?.();
        };

        self.handleInputChange = action((event) => {
            self.inputValue = event.currentTarget.value;
            self.debouncedSearch(self.inputValue);
        });

        self.handleInputFocus = () => {
            Mousetrap.bind('enter', self.handleEnterAndComma);
            Mousetrap.bind(',', self.handleEnterAndComma);
            Mousetrap.bind('backspace', self.handleBackspace);

            self.search(self.inputValue);
        };

        self.handleInputBlur = () => {
            Mousetrap.unbind('enter');
            Mousetrap.unbind(',');
            Mousetrap.unbind('backspace');
        };

        self.handleEnterAndComma = () => {
            const {allowAdd, displayProperty, idProperty, suggestions, value} = self.props;

            if (self.inputValue.length === 0) {
                return false;
            }

            const suggestion = suggestions.find((suggestion) => suggestion[displayProperty] === self.inputValue);
            if (suggestion) {
                self.handleSelect(suggestion);

                return false;
            }

            const item = value.find((item) => {
                return item[displayProperty].toLowerCase() === self.inputValue.toLowerCase();
            });
            if (allowAdd && !item) {
                self.handleSelect({[idProperty]: self.inputValue});
            }

            return false;
        };

        self.handleBackspace = () => {
            const {value} = self.props;
            if (self.inputValue.length > 0) {
                return true;
            }

            if (value.length === 0) {
                return false;
            }

            self.handleDelete(value[value.length - 1]);
        };

        self.handleSelect = action((newValue) => {
            const {onChange, onFinish, value} = self.props;

            onChange([...value, newValue]);
            self.inputValue = '';
            self.inputRef?.focus();

            onFinish?.();
        });

        self.handlePopoverClose = action(() => {
            self.displaySuggestions = false;
        });

        self.search = action((query) => {
            self.props.onSearch(query);
            self.displaySuggestions = true;
        });

        self.debouncedSearch = debounce(self.search, DEBOUNCE_TIME);
    },
    methods: {
        displaySuggestions: false,
        inputContainerRef: undefined,
        inputRef: undefined,
        inputValue: '',

        componentWillUnmount() {
            this.debouncedSearch.clear();
        },

        get popoverMinWidth(): number {
            return this.inputContainerRef ? this.inputContainerRef.scrollWidth - 10 : 0;
        },
    },
});

decorate(MultiAutoComplete, {
    displaySuggestions: observable,
    inputContainerRef: observable,
    inputRef: observable,
    inputValue: observable,
    popoverMinWidth: computed,
});

export default MultiAutoComplete;
