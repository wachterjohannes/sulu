import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import debounce from 'debounce';
import {extendableGeneric} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import Popover from '../Popover';
import Menu from '../Menu';
import Action from './Action';
import Option from './Option';
import DisplayValue from './DisplayValue';
import selectStyles from './select.scss';
import type {OptionSelectedVisualization, SelectChildren, SelectProps} from './types';
import type {ComponentProps, ReactElement} from 'react';

const HORIZONTAL_OFFSET = -20;
const VERTICAL_OFFSET = 2;

type Props<T> = Omit<
    SelectProps<T>,
    'closeOnSelect' | 'displayValue' | 'isOptionSelected' | 'onClose' | 'onSelect' | 'selectedVisualization'
> & {
    closeOnSelect: boolean,
    displayValue: string,
    isOptionSelected: (option: ReactElement<any>) => boolean,
    onClose?: () => void,
    onSelect: (value: T) => void,
    selectedVisualization?: OptionSelectedVisualization,
};

interface SelectSelf<T = any> {
    appendSearchText: (searchText: string) => void,
    availableButtonIndices: number[],
    buttonRefsByIndex: Map<number, HTMLButtonElement>,
    buttonTextsByIndex: Map<number, string>,
    clearSearchText: () => void,
    cloneAction: (
        originalAction: ReactElement<ComponentProps<typeof Action>>,
        index: number
    ) => ReactElement<ComponentProps<typeof Action>>,
    cloneChildren: () => SelectChildren<T>,
    cloneOption: (originalOption: ReactElement<any>, index: number) => ReactElement<any>,
    closeOptionList: () => void,
    debouncedClearSearchText: () => void,
    displayValueRef: HTMLButtonElement | null | undefined,
    firstSelectedIndex: number,
    focusedElementIndex: number,
    handleDisplayValueClick: () => void,
    handleKeyDown: (event: React.KeyboardEvent) => void,
    handleKeyPress: (event: React.KeyboardEvent) => void,
    handleOptionClick: (value: T) => void,
    handleOptionListClose: () => void,
    handleRequestFocus: (elementIndex: number) => () => void,
    open: boolean,
    openOptionList: () => void,
    props: Props<T>,
    requestFocus: (elementIndex: number) => void,
    searchText: string,
    selectedOptionRef: HTMLLIElement | null | undefined,
    setButtonRef: (index: number) => (ref?: HTMLButtonElement | null | undefined) => void,
    setDisplayValueRef: (ref?: HTMLButtonElement | null | undefined) => void,
    setSelectedOptionRef: (ref: HTMLLIElement | null | undefined, selected: boolean) => void,
}

const methods: ThisType<SelectSelf<any>> & Record<string, any> = {
    get buttonTextsByIndex(): Map<number, string> {
        return Array.from(this.buttonRefsByIndex.entries())
            .reduce((buttonTextsByIndex, [index, ref]: [number, HTMLButtonElement]) => {
                buttonTextsByIndex.set(index, ref.textContent);
                return buttonTextsByIndex;
            }, new Map());
    },

    get availableButtonIndices(): number[] {
        return Array.from(this.buttonRefsByIndex.keys());
    },

    get firstSelectedIndex() {
        let firstSelectedIndex = -1;

        React.Children.forEach(this.props.children, (child: any, index: number) => {
            if (!child || child.type !== Option || firstSelectedIndex !== -1 || !this.props.isOptionSelected(child)) {
                return;
            }

            firstSelectedIndex = index;
        });

        return firstSelectedIndex;
    },

    cloneOption(originalOption: ReactElement<any>, index: number): ReactElement<any> {
        const anchorWidth = this.displayValueRef ? this.displayValueRef.getBoundingClientRect().width : 0;

        return React.cloneElement(originalOption, {
            anchorWidth,
            onClick: this.handleOptionClick,
            selected: this.props.isOptionSelected(originalOption),
            selectedVisualization: this.props.selectedVisualization,
            requestFocus: this.handleRequestFocus(index),
            optionRef: this.setSelectedOptionRef,
            buttonRef: this.setButtonRef(index),
        });
    },

    cloneAction(originalAction: ReactElement<ComponentProps<typeof Action>>, index: number) {
        return React.cloneElement(originalAction, {
            afterAction: this.closeOptionList,
            buttonRef: this.setButtonRef(index),
            requestFocus: this.handleRequestFocus(index),
        });
    },

    cloneChildren(): SelectChildren<any> {
        return React.Children.map(this.props.children, (child: any, index: number) => {
            if (!child) {
                return child;
            }

            switch (child.type) {
                case Option:
                    return this.cloneOption(child, index);
                case Action:
                    return this.cloneAction(child, index);
                default:
                    return child;
            }
        });
    },
};

const Select = extendableGeneric(function Select<T>({
    icon,
    disabled,
    displayValue,
    skin,
}: Props<T>, ...[self]: Array<SelectSelf<T>>) {
    const clonedChildren = self.cloneChildren();

    return (
        <div
            className={selectStyles.select}
            onKeyDown={self.handleKeyDown}
            onKeyPress={self.handleKeyPress}
            role="none"
        >
            <DisplayValue
                disabled={disabled}
                displayValueRef={self.setDisplayValueRef}
                icon={icon}
                onClick={self.handleDisplayValueClick}
                skin={skin}
            >
                {displayValue}
            </DisplayValue>
            <Popover
                anchorElement={self.displayValueRef}
                centerChildElement={self.selectedOptionRef}
                horizontalOffset={HORIZONTAL_OFFSET}
                onClose={self.handleOptionListClose}
                open={self.open}
                verticalOffset={VERTICAL_OFFSET}
            >
                {
                    (setPopoverElementRef, popoverStyle) => (
                        <Menu
                            menuRef={setPopoverElementRef}
                            style={popoverStyle}
                        >
                            {React.Children.count(clonedChildren) > 0 ? clonedChildren : (
                                <Option disabled={true} value={null}>
                                    {translate('sulu_admin.no_options_available')}
                                </Option>
                            )}
                        </Menu>
                    )
                }
            </Popover>
        </div>
    );
}, {
    defaultProps: {
        closeOnSelect: true,
        disabled: false,
        skin: 'default',
    },
    methods,
    setup(self: SelectSelf<any>) {
        self.buttonRefsByIndex = new Map();
        self.searchText = '';

        self.focusedElementIndex = -1;
        self.open = false;

        self.setDisplayValueRef = action((ref?: HTMLButtonElement | null | undefined) => {
            if (ref) {
                self.displayValueRef = ref;
            }
        });

        self.setSelectedOptionRef = action((ref: HTMLLIElement | null | undefined, selected: boolean) => {
            if (!self.selectedOptionRef || (ref && selected)) {
                self.selectedOptionRef = ref;
            }
        });

        self.setButtonRef = (index: number) => action((ref?: HTMLButtonElement | null | undefined) => {
            if (ref) {
                self.buttonRefsByIndex.set(index, ref);

                if (index === self.focusedElementIndex) {
                    ref.focus();
                }
            } else if (self.buttonRefsByIndex.has(index)) {
                self.buttonRefsByIndex.delete(index);
            }
        });

        self.openOptionList = action(() => {
            self.open = true;
            self.clearSearchText();
            self.focusedElementIndex = self.firstSelectedIndex;
        });

        self.closeOptionList = action(() => {
            const {onClose} = self.props;

            if (!self.open) {
                return;
            }

            if (onClose) {
                onClose();
            }

            self.open = false;

            if (self.displayValueRef) {
                self.displayValueRef.focus();
            }
        });

        self.clearSearchText = action(() => {
            self.searchText = '';
        });
        self.debouncedClearSearchText = debounce(self.clearSearchText, 500);

        self.appendSearchText = action((searchText: string) => {
            self.searchText += searchText;

            const entries = Array.from(self.buttonTextsByIndex.entries());
            const hit = entries.find(([, text]) => text.toLowerCase().startsWith(self.searchText.toLowerCase()));

            if (hit) {
                self.requestFocus(hit[0]);
            }

            self.debouncedClearSearchText();
        });

        self.requestFocus = action((elementIndex: number) => {
            if (!self.buttonRefsByIndex.has(elementIndex)) {
                return;
            }

            self.focusedElementIndex = elementIndex;
            const ref = self.buttonRefsByIndex.get(elementIndex);

            if (ref) {
                ref.focus();
            }
        });

        self.handleOptionClick = (value) => {
            self.props.onSelect(value);

            if (self.props.closeOnSelect) {
                self.closeOptionList();
            }
        };
        self.handleDisplayValueClick = self.openOptionList;

        self.handleOptionListClose = self.closeOptionList;

        self.handleRequestFocus = (elementIndex: number) => () => {
            self.requestFocus(elementIndex);
        };

        self.handleKeyDown = (event: React.KeyboardEvent) => {
            if (['Enter', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
                if (!self.open) {
                    event.preventDefault();
                    self.openOptionList();

                    return;
                }
            }

            if (event.key === 'Escape') {
                if (self.open) {
                    event.preventDefault();
                    self.closeOptionList();

                    return;
                }
            }

            if (event.key === 'ArrowUp') {
                if (self.open) {
                    event.preventDefault();

                    self.clearSearchText();
                    self.requestFocus(
                        Math.max(
                            ...self.availableButtonIndices.filter((i) => i < self.focusedElementIndex)
                        )
                    );

                    return;
                }
            }

            if (event.key === 'ArrowDown') {
                if (self.open) {
                    event.preventDefault();

                    self.clearSearchText();
                    self.requestFocus(
                        Math.min(
                            ...self.availableButtonIndices.filter((i) => i > self.focusedElementIndex)
                        )
                    );

                    return;
                }
            }
        };

        self.handleKeyPress = (event: React.KeyboardEvent) => {
            if (!self.open) {
                return;
            }

            event.preventDefault();
            self.appendSearchText(event.key);
        };
    },
    statics: {
        Action,
        Divider: Menu.Divider,
        Option,
    },
});

decorate(Select, {
    displayValueRef: observable,
    selectedOptionRef: observable,
    buttonRefsByIndex: observable,
    searchText: observable,
    focusedElementIndex: observable,
    open: observable,
    buttonTextsByIndex: computed,
    availableButtonIndices: computed,
    firstSelectedIndex: computed,
});

export default Select;
