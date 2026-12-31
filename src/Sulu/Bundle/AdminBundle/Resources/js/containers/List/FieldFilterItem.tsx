import React from 'react';
import {action, autorun, computed, decorate, observable} from 'mobx';
import Mousetrap from 'mousetrap';
import {extendable} from '../../compat/extendable';
import ArrowMenu from '../../components/ArrowMenu';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import Loader from '../../components/Loader';
import {translate} from '../../utils/Translator';
import AbstractFieldFilterType from './fieldFilterTypes/AbstractFieldFilterType';
import listFieldFilterTypeRegistry from './registries/listFieldFilterTypeRegistry';
import fieldFilterItemStyles from './fieldFilterItem.scss';
import type {ReactNode} from 'react';

type Props = {
    column: string,
    filterType: string | null | undefined,
    filterTypeParameters: {[key: string]: unknown} | null | undefined,
    label: string,
    onChange: (column: string, value?: unknown) => void,
    onClick: (column: string) => void,
    onClose: () => void,
    onDelete: (column: string) => void,
    open: boolean,
    value: unknown,
};

const CLOSE_KEY = 'esc';
const CONFIRM_KEY = 'enter';

interface FieldFilterItemSelf {
    value: unknown,
    fieldFilterType: AbstractFieldFilterType<any>,
    valueDisposer: () => void,
    valueNodeDisposer: () => void,
    valueNodeLoading: boolean,
    valueNode: ReactNode | null | undefined,
    readonly propValue: unknown,
    setValueNodeLoading(valueNodeLoading: boolean): void,
    setValueNode(valueNode?: ReactNode | null | undefined): void,
    handleFieldFilterTypeChange: (value?: unknown) => void,
    handleButtonClick: () => void,
}

const FieldFilterItem = extendable(function FieldFilterItem(props: Props, self: FieldFilterItemSelf) {
    const {column, label, onClick, onClose, onDelete, open} = props;

    return (
        <ArrowMenu
            anchorElement={
                <span className={fieldFilterItemStyles.fieldFilterItem}>
                    <Chip
                        onClick={onClick}
                        onDelete={onDelete}
                        size="medium"
                        skin="primary"
                        value={column}
                    >
                        {label}: {self.valueNodeLoading
                            ? <Loader size={10} />
                            : self.valueNode
                        }
                    </Chip>
                </span>
            }
            onClose={onClose}
            open={open}
        >
            <ArrowMenu.Section>
                {self.fieldFilterType.getFormNode()}
                <div className={fieldFilterItemStyles.buttonContainer}>
                    <Button onClick={self.handleButtonClick} skin="link">{translate('sulu_admin.ok')}</Button>
                </div>
            </ArrowMenu.Section>
        </ArrowMenu>
    );
}, {
    setup(self) {
        self.handleFieldFilterTypeChange = action((value?: unknown) => {
            self.value = value;
        });

        self.handleButtonClick = () => {
            self.fieldFilterType.confirm();
            const {column, onChange} = self.props;
            onChange(column, self.value);
        };

        const {filterType, filterTypeParameters, onClose, open, value} = self.props;

        self.value = value;

        if (!filterType) {
            throw new Error(
                'The field does not have a "filterType". This should not happen and is likely a bug.'
            );
        }

        self.fieldFilterType = new (listFieldFilterTypeRegistry.get(filterType))(
            self.handleFieldFilterTypeChange,
            filterTypeParameters,
            value,
            listFieldFilterTypeRegistry.getOptions(filterType)
        );

        self.valueDisposer = autorun(() => {
            self.fieldFilterType.setValue(self.value);
        });

        self.valueNodeDisposer = autorun(() => {
            const valueNodePromise = self.fieldFilterType.getValueNode(self.propValue);

            if (valueNodePromise) {
                self.setValueNodeLoading(true);
                valueNodePromise.then(action((valueNode) => {
                    self.setValueNodeLoading(false);
                    self.setValueNode(valueNode);
                }));
            }
        });

        if (open) {
            Mousetrap.bind(CLOSE_KEY, onClose);
            Mousetrap.bind(CONFIRM_KEY, self.handleButtonClick);
        }
    },
    methods: {
        value: undefined,
        valueNodeLoading: false,
        valueNode: undefined,

        componentDidUpdate(prevProps: Props) {
            const {onClose, open, value} = this.props;
            if (prevProps.open === false && open === true) {
                this.value = value;
            }

            if (prevProps.open !== open) {
                if (open) {
                    Mousetrap.bind(CLOSE_KEY, onClose);
                    Mousetrap.bind(CONFIRM_KEY, this.handleButtonClick);
                } else {
                    Mousetrap.unbind(CLOSE_KEY);
                    Mousetrap.unbind(CONFIRM_KEY);
                }
            }
        },

        get propValue(): unknown {
            return this.props.value;
        },

        componentWillUnmount() {
            this.valueDisposer();
            this.valueNodeDisposer();
            this.fieldFilterType.destroy();

            if (this.props.open) {
                Mousetrap.unbind(CLOSE_KEY);
                Mousetrap.unbind(CONFIRM_KEY);
            }
        },

        setValueNodeLoading(valueNodeLoading: boolean) {
            this.valueNodeLoading = valueNodeLoading;
        },

        setValueNode(valueNode?: ReactNode | null | undefined) {
            this.valueNode = valueNode;
        },
    },
});

decorate(FieldFilterItem, {
    value: observable,
    valueNodeLoading: observable,
    valueNode: observable,
    propValue: computed,
    setValueNodeLoading: action,
    setValueNode: action,
    componentDidUpdate: action,
});

export default FieldFilterItem;
