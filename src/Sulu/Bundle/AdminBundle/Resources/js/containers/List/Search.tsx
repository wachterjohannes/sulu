import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Input from '../../components/Input/Input';
import {translate} from '../../utils/Translator';

type Props = {
    onSearch: (search?: string | null | undefined) => void,
    value: string | null | undefined,
};

interface SearchSelf {
    collapsed: boolean,
    value: string | null | undefined,
    setCollapsed(collapsed: boolean): void,
    setValue(value?: string | null | undefined): void,
    updateValue(value?: string | null | undefined): void,
    handleChange: (value?: string | null | undefined) => void,
    handleKeyPress: (key?: string | null | undefined) => void,
    search: () => void,
    handleBlur: () => void,
    handleIconClick: () => void,
    handleClearClick: () => void,
}

const Search = extendable(function Search(props: Props, self: SearchSelf) {
    return (
        <label aria-label={translate('sulu_admin.list_search_placeholder')}>
            <Input
                collapsed={self.collapsed}
                icon="su-search"
                onBlur={self.handleBlur}
                onChange={self.handleChange}
                onClearClick={self.handleClearClick}
                onIconClick={self.handleIconClick}
                onKeyPress={self.handleKeyPress}
                placeholder={translate('sulu_admin.list_search_placeholder')}
                skin="dark"
                value={self.value}
            />
        </label>
    );
}, {
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            self.setValue(value);
        };

        self.handleKeyPress = (key?: string | null | undefined) => {
            if (key === 'Enter') {
                self.search();
            }
        };

        self.search = () => {
            if (!self.collapsed && !self.value) {
                self.setCollapsed(true);
            }

            self.props.onSearch(self.value);
        };

        self.handleBlur = () => {
            self.search();
        };

        self.handleIconClick = () => {
            if (self.collapsed) {
                self.setCollapsed(false);
            }
        };

        self.handleClearClick = () => {
            self.setValue(undefined);
            self.search();
        };
    },
    methods: {
        collapsed: true,
        value: undefined,

        componentDidUpdate(prevProps: Props) {
            if (prevProps.value !== this.props.value) {
                this.updateValue(this.props.value);
            }
        },

        setCollapsed(collapsed: boolean) {
            this.collapsed = collapsed;
        },

        setValue(value?: string | null | undefined) {
            this.value = value;
        },

        updateValue(value?: string | null | undefined) {
            this.setValue(value);

            if (value) {
                this.setCollapsed(false);
            }
        },

        componentDidMount() {
            this.updateValue(this.props.value);
        },
    },
});

decorate(Search, {
    collapsed: observable,
    value: observable,
    setCollapsed: action,
    setValue: action,
});

export default Search;
