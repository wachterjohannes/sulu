import React from 'react';
import equals from 'fast-deep-equal';
import {action, computed, decorate, observable, toJS} from 'mobx';
import debounce from 'debounce';
import {extendable} from '../../compat/extendable';
import Input from '../Input';
import AutoCompletePopover from '../AutoCompletePopover';
import singleAutoCompleteStyles from './singleAutoComplete.scss';


const LENS_ICON = 'su-search';
const DEBOUNCE_TIME = 300;

type Props = {
    disabled: boolean,
    displayProperty: string,
    id?: string,
    loading?: boolean,
    onChange: (value?: Record<string, any> | null | undefined) => void,
    onFinish?: () => void,
    /** Called with a debounce when text is entered inside the input */
    onSearch: (query: string) => void,
    placeholder?: string,
    searchProperties: Array<string>,
    suggestions: Array<Record<string, any>>,
    value: Record<string, any> | null | undefined,
};

interface SingleAutoCompleteSelf {
    debouncedSearch: debounce.DebouncedFunction<(query: string | null | undefined) => void>,
    displaySuggestions: boolean,
    handleInputChange: (value?: string | null | undefined) => void,
    handleInputFocus: () => void,
    handlePopoverClose: () => void,
    handlePopoverSelect: (value: Record<string, any>) => void,
    inputContainerRef: any,
    inputValue: string | null | undefined,
    overrideValue: boolean,
    popoverMinWidth: number,
    props: Props,
    search: (query: string | null | undefined) => void,
    setInputContainerRef: (inputContainerRef?: any | null | undefined) => void,
    setInputValue: (value?: string | null | undefined) => void,
}

const SingleAutoComplete = extendable(function SingleAutoComplete({
    disabled,
    id,
    loading,
    onFinish,
    placeholder,
    searchProperties,
    suggestions,
}: Props, self: SingleAutoCompleteSelf) {
    const {inputValue} = self;

    // The mousetrap class is required to allow mousetrap catch key bindings for up and down keys
    return (
        <div className={singleAutoCompleteStyles.singleAutoComplete}>
            <Input
                autocomplete="off"
                disabled={disabled}
                icon={LENS_ICON}
                id={id}
                inputClass="mousetrap"
                inputContainerRef={self.setInputContainerRef}
                loading={loading}
                onBlur={onFinish}
                onChange={self.handleInputChange}
                onFocus={self.handleInputFocus}
                placeholder={placeholder}
                value={inputValue}
            />
            <AutoCompletePopover
                anchorElement={self.inputContainerRef}
                minWidth={self.popoverMinWidth}
                onClose={self.handlePopoverClose}
                onSelect={self.handlePopoverSelect}
                open={!disabled && self.displaySuggestions && suggestions.length > 0}
                query={inputValue}
                searchProperties={searchProperties}
                suggestions={suggestions}
            />
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {
                displayProperty,
                value,
            } = this.props;

            if (!equals(toJS(prevProps.value), toJS(value))){
                this.setInputValue(value ? value[displayProperty] : undefined);
            }
        },

        componentWillUnmount() {
            this.debouncedSearch.clear();
        },

        setInputValue(value?: string | null | undefined) {
            this.inputValue = value;
        },

        get popoverMinWidth(): number {
            return this.inputContainerRef ? this.inputContainerRef.scrollWidth - 10 : 0;
        },
    },
    setup(self) {
        self.displaySuggestions = false;
        self.inputValue = self.props.value ? self.props.value[self.props.displayProperty] : undefined;

        self.overrideValue = false;

        self.setInputContainerRef = action((inputContainerRef?: any | null | undefined) => {
            if (inputContainerRef) {
                self.inputContainerRef = inputContainerRef;
            }
        });

        self.search = action((query: string | null | undefined) => {
            self.props.onSearch(query as string);
            self.displaySuggestions = true;
        });
        self.debouncedSearch = debounce(self.search, DEBOUNCE_TIME);

        self.handlePopoverSelect = (value: Record<string, any>) => {
            const {
                displayProperty,
                onChange,
            } = self.props;

            self.setInputValue(value ? value[displayProperty] : undefined);
            onChange(value);
        };

        self.handleInputChange = (value?: string | null | undefined) => {
            if (!value) {
                self.props.onChange(undefined);
            }

            self.setInputValue(value);
            self.debouncedSearch(self.inputValue);
        };

        self.handleInputFocus = action(() => {
            self.search(self.inputValue || '');
        });

        self.handlePopoverClose = action(() => {
            self.displaySuggestions = false;
        });
    },
});

decorate(SingleAutoComplete, {
    inputContainerRef: observable,
    displaySuggestions: observable,
    inputValue: observable,
    setInputValue: action,
    popoverMinWidth: computed,
});

export default SingleAutoComplete;
