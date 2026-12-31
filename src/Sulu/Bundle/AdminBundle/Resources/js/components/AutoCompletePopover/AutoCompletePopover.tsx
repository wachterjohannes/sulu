import React from 'react';
import Mousetrap from 'mousetrap';
import {computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Menu from '../Menu';
import Popover from '../Popover';
import Suggestion from './Suggestion';
import autoCompletePopoverStyles from './autoCompletePopover.scss';

type Props = {
    anchorElement: any,
    idProperty: string,
    minWidth: number,
    onClose?: () => void,
    onSelect: (suggestion: Record<string, any>) => void,
    open: boolean,
    query: string | null | undefined,
    searchProperties: Array<string>,
    suggestions: Array<Record<string, any>>,
};

const AutoCompletePopover = extendable(function AutoCompletePopover(props: Props, self) {
    const {
        anchorElement,
        idProperty,
        minWidth,
        onSelect,
        open,
        query,
        searchProperties,
        suggestions,
    } = props;

    return (
        <Popover
            anchorElement={anchorElement}
            horizontalOffset={5}
            onClose={self.handlePopoverClose}
            open={open}
            popoverChildRef={self.setSuggestionsRef}
            verticalOffset={-2}
        >
            {
                (setPopoverElementRef, popoverStyle) => (
                    <Menu
                        menuRef={setPopoverElementRef}
                        style={popoverStyle}
                    >
                        {suggestions.map((searchResult) => (
                            <Suggestion
                                key={searchResult[idProperty]}
                                minWidth={minWidth}
                                onSelect={onSelect}
                                query={query}
                                value={searchResult}
                            >
                                {(highlight) => searchProperties.map((field) => (
                                    <span className={autoCompletePopoverStyles.column} key={field}>
                                        {highlight(searchResult[field])}
                                    </span>
                                ))}
                            </Suggestion>
                        ))}
                    </Menu>
                )
            }
        </Popover>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        idProperty: 'id',
        minWidth: 0,
    },
    setup(self) {
        self.setSuggestionsRef = (suggestionsRef?: any) => {
            self.suggestionsRef = suggestionsRef;
        };

        self.handlePopoverClose = () => {
            if (self.props.onClose) {
                self.props.onClose();
            }
        };

        self.handleUp = () => {
            const previousButton = self.buttons[self.activeButtonIndex - 1];
            if (previousButton) {
                previousButton.focus();
            }
        };

        self.handleDown = () => {
            const nextButton = self.buttons[self.activeButtonIndex + 1];
            if (nextButton) {
                nextButton.focus();
            }
        };
    },
    methods: {
        get buttons(): Array<HTMLButtonElement> {
            if (!this.suggestionsRef) {
                return [];
            }

            return Array.from(this.suggestionsRef.getElementsByTagName('button'));
        },

        get activeButtonIndex(): number {
            return this.buttons.findIndex((button) => button === document.activeElement);
        },

        componentDidMount() {
            if (this.props.open === true) {
                Mousetrap.bind('up', this.handleUp);
                Mousetrap.bind('down', this.handleDown);
            }
        },

        componentDidUpdate(prevProps: Props) {
            if (this.props.open === true && prevProps.open === false) {
                Mousetrap.bind('up', this.handleUp);
                Mousetrap.bind('down', this.handleDown);
            }

            if (this.props.open === false && prevProps.open === true) {
                Mousetrap.unbind('up');
                Mousetrap.unbind('down');
            }
        },
    },
});

decorate(AutoCompletePopover, {
    suggestionsRef: observable,
    buttons: computed,
    activeButtonIndex: computed,
});

export default AutoCompletePopover;
