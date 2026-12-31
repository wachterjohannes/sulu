import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Input from '../Input';
import CroppedText from '../CroppedText';
import Icon from '../Icon';
import ItemButton from './ItemButton';
import itemStyles from './item.scss';
import type {ItemButtonConfig} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    active: boolean,
    buttons?: Array<ItemButtonConfig>,
    children: string,
    disabled: boolean,
    hasChildren: boolean,
    id: string | number,
    indicators?: Array<ReactNode>,
    onClick?: ((id: string | number) => void) | null | undefined,
    onDoubleClick?: ((id: string | number) => void) | null | undefined,
    onOrderChange?: ((id: string | number, order: number) => Promise<boolean>) | null | undefined,
    order?: number,
    selected: boolean,
    showOrderField: boolean,
};

const Item = extendable(function Item(props: Props, self) {
    const {active, children, disabled, hasChildren, indicators, showOrderField, selected} = props;

    const itemClass = classNames(
        itemStyles.item,
        {
            [itemStyles.active]: active,
            [itemStyles.disabled]: disabled,
            [itemStyles.selected]: selected,
            [itemStyles.orderFieldShown]: showOrderField,
        }
    );

    return (
        <div
            className={itemClass}
            onClick={self.handleClick}
            onDoubleClick={self.handleDoubleClick}
            role="button"
        >
            {!showOrderField &&
                <span className={itemStyles.buttons}>
                    {self.renderButtons()}
                </span>
            }
            {showOrderField &&
                <div className={itemStyles.orderInput}>
                    <Input
                        alignment="center"
                        onBlur={self.handleOrderBlur}
                        onChange={self.handleOrderChange}
                        onKeyPress={self.handleOrderKeyPress}
                        value={self.order}
                    />
                </div>
            }
            <span className={itemStyles.text}>
                <CroppedText>{children}</CroppedText>
            </span>
            {indicators && indicators.map((indicator, index) => (
                <span className={itemStyles.indicator} key={index}>
                    {indicator}
                </span>
            ))}
            <span className={itemStyles.children}>
                {hasChildren &&
                    <Icon name="su-angle-right" />
                }
            </span>
        </div>
    );
}, {
    defaultProps: {
        active: false,
        disabled: false,
        hasChildren: false,
        selected: false,
        showOrderField: false,
    },
    setup(self) {
        self.order = self.props.order;

        self.handleClick = () => {
            const {onClick, id} = self.props;

            if (onClick) {
                onClick(id);
            }
        };

        self.handleDoubleClick = () => {
            const {onDoubleClick, id, showOrderField} = self.props;

            if (showOrderField) {
                return;
            }

            if (onDoubleClick) {
                onDoubleClick(id);
            }
        };

        self.handleOrderChange = action((order?: string | null | undefined) => {
            if (!order) {
                self.order = undefined;
            }

            const numericOrder = parseInt(order || '');
            if (isNaN(numericOrder)) {
                return;
            }

            self.order = numericOrder;
        });

        self.handleOrderBlur = () => {
            const {id, onOrderChange, order} = self.props;

            if (onOrderChange && self.order && order !== self.order) {
                onOrderChange(id, self.order).then(action((ordered) => {
                    if (!ordered) {
                        self.order = self.props.order;
                    }
                }));
            }
        };

        self.handleOrderKeyPress = (key: string | null | undefined, event: React.KeyboardEvent<HTMLInputElement>) => {
            if (key === 'Enter') {
                event.currentTarget.blur();
            }
        };

        self.renderButtons = (): Array<ReactElement<ComponentProps<typeof ItemButton>>> | null | undefined => {
            const {buttons, id} = self.props;

            if (!buttons) {
                return null;
            }

            return buttons.map((button: ItemButtonConfig, index: number) => {
                const key = `button-${index}`;

                return (
                    <ItemButton {...button} id={id} key={key} />
                );
            });
        };
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {order} = this.props;
            if (prevProps.order !== order) {
                this.order = order;
            }
        },
    },
});

decorate(Item, {
    order: observable,
    componentDidUpdate: action,
});

export default Item;
