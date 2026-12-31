import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {Icon, Input, Popover} from '../../components';
import languageSelectStyles from './language-select.scss';

import type {LanguageType} from './types';
import type {ReactNode} from 'react';

type Props = {
    ariaLabel: string,
    languages: Array<LanguageType>,
    messages: {
        allLanguages: string,
        searchLanguages: string,
        suggestedLanguages: string,
    },
    onChange: (locale: string) => void,
    suffix?: string | null | undefined,
    /** Locales configured for the current webspace, offered before the complete list. */
    suggestedLocales: Array<string>,
    value: string | null | undefined,
};

type Self = {
    buttonRef: HTMLButtonElement | null | undefined,
    handleButtonClick: () => void,
    handleClose: () => void,
    handleLanguageClick: (event: React.SyntheticEvent<HTMLButtonElement>) => void,
    handleSearchChange: (searchTerm?: string | null | undefined) => void,
    matchingLanguages: Array<LanguageType>,
    open: boolean,
    props: Props,
    remainingLanguages: Array<LanguageType>,
    renderLanguages: (languages: Array<LanguageType>) => ReactNode,
    searchTerm: string,
    selectedLanguage: LanguageType | null | undefined,
    setButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    setButtonRefAction: (ref?: HTMLButtonElement | null | undefined) => void,
    suggestedLanguages: Array<LanguageType>,
};

/**
 * @internal
 *
 * Picking a target language means finding one entry among more than a hundred, which a plain select does not
 * support. The languages are offered in a searchable grid instead, with the ones used by the webspace first.
 */
export default extendable(function LanguageSelect(props: Props, self: Self) {
    const {
        ariaLabel,
        messages: {
            allLanguages: allLanguagesMessage,
            searchLanguages: searchLanguagesMessage,
            suggestedLanguages: suggestedLanguagesMessage,
        },
        suffix,
    } = props;

    const selectedLanguage = self.selectedLanguage;

    return (
        <Fragment>
            <button
                aria-label={ariaLabel}
                className={classNames(
                    languageSelectStyles.button,
                    {[languageSelectStyles.buttonOpen]: self.open}
                )}
                onClick={self.handleButtonClick}
                ref={self.setButtonRef}
                type="button"
            >
                {selectedLanguage ? renderLabel(selectedLanguage.label) : null}
                {suffix && <span className={languageSelectStyles.suffix}>{' (' + suffix + ')'}</span>}
                <Icon className={languageSelectStyles.angle} name={self.open ? 'su-angle-up' : 'su-angle-down'} />
            </button>

            {self.buttonRef &&
                <Popover
                    anchorElement={self.buttonRef}
                    onClose={self.handleClose}
                    open={self.open}
                    verticalOffset={8}
                >
                    {(setPopoverRef, popoverStyles) => (
                        <div
                            className={languageSelectStyles.popover}
                            ref={setPopoverRef}
                            style={popoverStyles}
                        >
                            <div className={languageSelectStyles.search}>
                                <Input
                                    icon="su-search"
                                    onChange={self.handleSearchChange}
                                    placeholder={searchLanguagesMessage}
                                    value={self.searchTerm}
                                />
                            </div>

                            <div className={languageSelectStyles.list}>

                                {self.suggestedLanguages.length > 0 &&
                                    <Fragment>
                                        <div className={languageSelectStyles.sectionTitle}>
                                            {suggestedLanguagesMessage}
                                        </div>
                                        {self.renderLanguages(self.suggestedLanguages)}
                                    </Fragment>
                                }

                                {self.remainingLanguages.length > 0 &&
                                    <Fragment>
                                        <div className={languageSelectStyles.sectionTitle}>
                                            {allLanguagesMessage}
                                        </div>
                                        {self.renderLanguages(self.remainingLanguages)}
                                    </Fragment>
                                }
                            </div>
                        </div>
                    )}
                </Popover>
            }
        </Fragment>
    );
}, {
    methods: {
        get matchingLanguages(): Array<LanguageType> {
            const {languages} = this.props;
            const searchTerm = this.searchTerm.trim().toLowerCase();

            if (!searchTerm) {
                return languages;
            }

            return languages.filter((language) => language.label.toLowerCase().includes(searchTerm));
        },

        get suggestedLanguages(): Array<LanguageType> {
            const {suggestedLocales} = this.props;
            const suggested = suggestedLocales.map(normalizeLocale);
            const suggestedBases = suggested.map(baseLocale);

            return this.matchingLanguages.filter((language) => {
                const locale = normalizeLocale(language.locale);

                // a webspace configured for "en" is served by every english variant, "en-gb" among them
                return suggested.includes(locale) || suggestedBases.includes(baseLocale(locale));
            });
        },

        get remainingLanguages(): Array<LanguageType> {
            const suggested = this.suggestedLanguages;

            return this.matchingLanguages.filter((language) => !suggested.includes(language));
        },

        get selectedLanguage(): LanguageType | null | undefined {
            const {languages, value} = this.props;

            return languages.find((language) => language.locale.toLowerCase() === value?.toLowerCase());
        },
    },
    setup(self) {
        extendObservable(self, {
            open: false,
            searchTerm: '',
            buttonRef: undefined,
        });

        self.setButtonRef = (ref?: HTMLButtonElement | null | undefined) => {
            self.setButtonRefAction(ref);
        };

        self.setButtonRefAction = action((ref?: HTMLButtonElement | null | undefined) => {
            self.buttonRef = ref;
        });

        self.handleButtonClick = action(() => {
            self.open = !self.open;
            self.searchTerm = '';
        });

        self.handleClose = action(() => {
            self.open = false;
        });

        self.handleSearchChange = action((searchTerm?: string | null | undefined) => {
            self.searchTerm = searchTerm || '';
        });

        self.handleLanguageClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
            const {onChange} = self.props;
            const locale = event.currentTarget.dataset.locale;

            self.handleClose();

            if (locale) {
                onChange(locale);
            }
        };

        self.renderLanguages = (languages: Array<LanguageType>) => {
            const {value} = self.props;

            return (
                <div className={languageSelectStyles.grid}>
                    {languages.map((language) => {
                        const selected = language.locale.toLowerCase() === value?.toLowerCase();

                        return (
                            <button
                                className={classNames(
                                    languageSelectStyles.language,
                                    {[languageSelectStyles.selected]: selected}
                                )}
                                data-locale={language.locale}
                                key={language.locale}
                                onClick={self.handleLanguageClick}
                                type="button"
                            >
                                {selected && <Icon className={languageSelectStyles.check} name="su-check" />}
                                {renderLabel(language.label)}
                            </button>
                        );
                    })}
                </div>
            );
        };
    },
});

/**
 * Labels carry their variant in brackets, for example "English (British)". The variant is set apart so the
 * language itself stays readable in a dense grid.
 */
function normalizeLocale(locale: string): string {
    return locale.toLowerCase().replace(/_/g, '-');
}

function baseLocale(locale: string): string {
    return normalizeLocale(locale).split('-')[0];
}

function renderLabel(label: string) {
    const match = label.match(/^([^(]+)\s*(\(.+\))$/);

    if (!match) {
        return <span className={languageSelectStyles.name}>{label}</span>;
    }

    return (
        <Fragment>
            <span className={languageSelectStyles.name}>{match[1].trim()}</span>
            <span className={languageSelectStyles.variant}>{match[2]}</span>
        </Fragment>
    );
}
