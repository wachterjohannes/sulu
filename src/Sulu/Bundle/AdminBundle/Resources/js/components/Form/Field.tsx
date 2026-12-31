import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import ArrowMenu from '../ArrowMenu';
import Grid from '../Grid';
import Icon from '../Icon';
import FieldMarkers from './FieldMarkers';
import fieldStyles from './field.scss';
import gridStyles from './grid.scss';
import type {ColSpan} from '../Grid';
import type {ReactElement, ReactNode} from 'react';
import type {FormFieldTypes} from './types';

type Props<T extends string | number> = {
    children: ReactNode,
    colSpan: ColSpan,
    description?: string,
    error?: string,
    id?: string,
    label?: string,
    multilingual: boolean,
    onTypeChange?: (type: T) => void,
    required: boolean,
    skin?: 'light' | 'dark',
    spaceAfter: ColSpan,
    type?: T,
    types?: FormFieldTypes,
};

interface FieldSelf {
    handleArrowMenuClose: () => void,
    handleArrowMenuOpen: () => void,
    handleTypeChange: (type: any) => void,
    open: boolean,
    renderType: () => ReactElement,
    readonly selectedType: FormFieldTypes[number] | undefined,
}

const Field = extendableGeneric(function Field<T extends string | number>({
    children,
    colSpan,
    description,
    error,
    id,
    label,
    multilingual,
    required,
    skin,
    spaceAfter,
    types,
}: Props<T>, ...[self]: Array<FieldSelf>) {
    const {selectedType} = self;

    const fieldClass = classNames(
        fieldStyles.field,
        skin && fieldStyles[skin],
        {
            [fieldStyles.error]: !!error,
        }
    );

    return (
        <Grid.Item
            className={gridStyles.gridItem}
            colSpan={colSpan}
            spaceAfter={spaceAfter}
        >
            <div className={fieldClass}>
                {label &&
                    <label
                        className={fieldStyles.label}
                        htmlFor={id}
                    >
                        {label}
                        {selectedType && types &&
                            <ArrowMenu
                                anchorElement={self.renderType()}
                                onClose={self.handleArrowMenuClose}
                                open={self.open}
                            >
                                <ArrowMenu.SingleItemSection
                                    onChange={self.handleTypeChange}
                                    value={selectedType.value}
                                >
                                    {types.map((type) => (
                                        <ArrowMenu.Item key={type.value} value={type.value}>
                                            {type.label}
                                        </ArrowMenu.Item>
                                    ))}
                                </ArrowMenu.SingleItemSection>
                            </ArrowMenu>
                        }
                        <FieldMarkers multilingual={multilingual} required={required} />
                    </label>
                }
                {children}
                {description &&
                    <div className={fieldStyles.descriptionLabel}>
                        {description}
                    </div>
                }
                <div className={fieldStyles.errorLabel}>
                    {error}
                </div>
            </div>
        </Grid.Item>
    );
}, {
    defaultProps: {
        colSpan: 12,
        multilingual: true,
        required: false,
        spaceAfter: 0,
    },
    setup(self) {
        self.handleArrowMenuOpen = action(() => {
            self.open = true;
        });

        self.handleArrowMenuClose = action(() => {
            self.open = false;
        });

        self.handleTypeChange = action((type: any) => {
            const {onTypeChange} = self.props;

            if (!onTypeChange) {
                return;
            }

            self.open = false;
            onTypeChange(type);
        });
    },
    methods: {
        open: false,

        get selectedType(): FieldSelf['selectedType'] {
            const {type, types} = this.props;

            return types?.find((currentType: FormFieldTypes[number]) => currentType.value === type);
        },

        renderType() {
            const {selectedType} = this;

            if (!selectedType) {
                return <span />;
            }

            return (
                <button className={fieldStyles.type} onClick={this.handleArrowMenuOpen} type="button">
                    <span className={fieldStyles.typeDelimiter}>•</span>
                    {selectedType.label}<Icon className={fieldStyles.typeIcon} name="su-angle-down" />
                </button>
            );
        },
    },
});

decorate(Field, {
    open: observable,
    selectedType: computed,
});

export default Field;
