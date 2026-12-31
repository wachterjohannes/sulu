import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Button from '../Button';
import ButtonGroup from '../ButtonGroup';
import Input from '../Input';
import Loader from '../Loader';
import SingleSelect from '../SingleSelect';
import {translate} from '../../utils/Translator';
import paginationStyles from './pagination.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    currentLimit: number,
    currentPage: number | null | undefined,
    loading: boolean,
    onLimitChange: (limit: number) => void,
    onPageChange: (page: number) => void,
    totalPages: number | null | undefined,
};

const AVAILABLE_LIMITS = [10, 20, 50, 100];

interface PaginationSelf {
    currentInputValue: number | null | undefined,
    handleInputBlur: () => void,
    handleInputChange: (value?: string | null | undefined) => void,
    handleInputKeyPress: (key?: string | null | undefined) => void,
    handleLimitChange: (value: string | number) => void,
    handleNextClick: () => void,
    handlePreviousClick: () => void,
    hasNextPage: () => boolean,
    hasPreviousPage: () => boolean,
    props: Props,
    validateAndSubmitInputValue: () => void,
}

const Pagination = extendable(function Pagination(props: Props, self: PaginationSelf) {
    const {currentInputValue} = self;
    const {children, loading, totalPages, currentLimit} = self.props;

    return (
        <section>
            {children}
            <nav className={paginationStyles.pagination}>
                <span className={paginationStyles.display}>{translate('sulu_admin.per_page')}:</span>
                <span>
                    <SingleSelect onChange={self.handleLimitChange} skin="dark" value={currentLimit}>
                        {AVAILABLE_LIMITS.map((limit) => (
                            <SingleSelect.Option key={limit} value={limit}>
                                {limit}
                            </SingleSelect.Option>
                        ))}
                    </SingleSelect>
                </span>

                <div className={paginationStyles.loader}>
                    {loading && <Loader size={24} />}
                </div>
                <span>
                    {translate('sulu_admin.page')}:
                </span>
                <span className={paginationStyles.inputContainer}>
                    <Input
                        alignment="center"
                        inputMode="numeric"
                        onBlur={self.handleInputBlur}
                        onChange={self.handleInputChange}
                        onKeyPress={self.handleInputKeyPress}
                        skin="dark"
                        type="text"
                        value={currentInputValue}
                    />
                </span>
                <span className={paginationStyles.display}>
                    {translate('sulu_admin.of')} {totalPages}
                </span>
                <ButtonGroup>
                    <Button
                        disabled={!self.hasPreviousPage()}
                        icon="su-angle-left"
                        onClick={self.handlePreviousClick}
                    />
                    <Button
                        disabled={!self.hasNextPage()}
                        icon="su-angle-right"
                        onClick={self.handleNextClick}
                    />
                </ButtonGroup>
            </nav>
        </section>
    );
}, {
    defaultProps: {
        loading: false,
    },
    methods: {
        componentDidMount() {
            const {currentPage} = this.props;

            this.currentInputValue = currentPage;
            this.validateAndSubmitInputValue();
        },

        componentDidUpdate(prevProps: Props) {
            const {currentPage, totalPages} = this.props;

            if (prevProps.currentPage !== currentPage) {
                this.currentInputValue = currentPage;
                this.validateAndSubmitInputValue();
            }

            if (prevProps.totalPages !== totalPages) {
                this.validateAndSubmitInputValue();
            }
        },
    },
    setup(self) {
        self.currentInputValue = 1;

        self.hasNextPage = () => {
            const {currentPage, totalPages} = self.props;
            if (!currentPage || !totalPages) {
                return false;
            }

            return currentPage < totalPages;
        };

        self.hasPreviousPage = () => {
            const {currentPage} = self.props;
            if (!currentPage) {
                return false;
            }

            return currentPage > 1;
        };

        self.handlePreviousClick = () => {
            const {currentPage, onPageChange} = self.props;
            if (!self.hasPreviousPage() || !currentPage) {
                return;
            }

            onPageChange(currentPage - 1);
        };

        self.handleNextClick = () => {
            const {currentPage, onPageChange} = self.props;
            if (!self.hasNextPage() || !currentPage) {
                return;
            }

            onPageChange(currentPage + 1);
        };

        self.handleLimitChange = (value: string | number) => {
            const {currentLimit, onLimitChange} = self.props;
            const selected = parseInt(String(value));

            if (selected !== currentLimit) {
                onLimitChange(selected);
            }
        };

        self.handleInputChange = action((value?: string | null | undefined) => {
            if (value === undefined) {
                self.currentInputValue = undefined;
                return;
            }

            const page = parseInt(String(value));

            if (!isNaN(page)) {
                self.currentInputValue = page;
            }
        });

        self.handleInputBlur = () => {
            self.validateAndSubmitInputValue();
        };

        self.handleInputKeyPress = (key?: string | null | undefined) => {
            if (key === 'Enter') {
                self.validateAndSubmitInputValue();
            }
        };

        self.validateAndSubmitInputValue = action(() => {
            const {currentPage, onPageChange, totalPages} = self.props;
            let page = self.currentInputValue;

            if (!page || !totalPages || page < 1) {
                page = 1;
            } else if (page > totalPages) {
                page = totalPages;
            }

            if (page !== currentPage) {
                onPageChange(page);
            }

            self.currentInputValue = currentPage;
        });
    },
});

decorate(Pagination, {
    currentInputValue: observable,
    componentDidMount: action,
    componentDidUpdate: action,
});

export default Pagination;
