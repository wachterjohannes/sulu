import React, {Fragment} from 'react';
import classNames from 'classnames';
import {action, computed, decorate, observable} from 'mobx';
import log from 'loglevel';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import SingleSelect from '../SingleSelect';
import {translate} from '../../utils';
import blockStyles from './block.scss';
import ActionPopover from './ActionPopover';
import type {ActionConfig} from './types';
import type {ReactNode} from 'react';

type Props<T extends string> = {
    actions: Array<ActionConfig>,
    activeType?: T,
    children: ReactNode,
    expanded: boolean,
    handle?: ReactNode,
    icons?: Array<string>,
    navigationId?: string,
    onCollapse?: () => void,
    onExpand?: () => void,
    onRemove?: () => void, // @deprecated
    onSettingsClick?: () => void,
    onTypeChange?: (type: T) => void,
    selected: boolean,
    types?: {[type: string]: string},
};

const Block = extendableGeneric(function Block<T extends string>(props: Props<T>, ...[self]: Array<any>) {
    const {
        activeType,
        children,
        handle,
        icons,
        navigationId,
        onCollapse,
        onExpand,
        onSettingsClick,
        selected,
        types,
    } = props;

    const expanded = props.expanded || (!onCollapse && !onExpand);

    const blockClass = classNames(
        blockStyles.block,
        {
            [blockStyles.expanded]: expanded,
            [blockStyles.selected]: selected,
        }
    );

    return (
        <section
            className={blockClass}
            data-sulu-block-id={navigationId}
            onClick={self.handleExpand}
            role="switch"
        >
            {handle &&
                <div className={blockStyles.handle}>
                    {handle}
                </div>
            }
            <div className={blockStyles.content}>
                <header className={blockStyles.header}>
                    {expanded
                        ? <Fragment>
                            {types && Object.keys(types).length > 1 &&
                                <div className={blockStyles.types}>
                                    <SingleSelect onChange={self.handleTypeChange} value={activeType}>
                                        {Object.keys(types).map((key) => (
                                            // @ts-ignore
                                            <SingleSelect.Option key={key} value={key}>
                                                {types[key]}
                                            </SingleSelect.Option>
                                        ))}
                                    </SingleSelect>
                                </div>
                            }
                            {icons &&
                                <div className={blockStyles.icons}>
                                    {icons.map((icon) => <Icon key={icon} name={icon} />)}
                                </div>
                            }
                            <div className={blockStyles.iconButtons}>
                                {self.actions.length > 0 && (
                                    <button
                                        onClick={self.handleActionsButtonClick}
                                        ref={self.setActionsButtonRef}
                                        type="button"
                                    >
                                        <Icon
                                            name="su-more-circle"
                                        />
                                    </button>
                                ) }
                                {onSettingsClick && (
                                    <button
                                        onClick={onSettingsClick}
                                        type="button"
                                    >
                                        <Icon name="su-cog" />
                                    </button>
                                )}
                                {onCollapse && onExpand && (
                                    <button
                                        onClick={self.handleCollapse}
                                        type="button"
                                    >
                                        <Icon name="su-collapse-vertical" />
                                    </button>
                                )}
                            </div>
                            <ActionPopover
                                actions={self.actions}
                                anchorElement={self.actionsButtonRef}
                                onClose={self.handleActionsPopoverClose}
                                open={self.showActionsPopover}
                            />
                        </Fragment>
                        : <Fragment>
                            {icons &&
                                <div className={blockStyles.icons}>
                                    {icons.map((icon) => <Icon key={icon} name={icon} />)}
                                </div>
                            }
                            {types && activeType && <div className={blockStyles.type}>{types[activeType]}</div>}
                            {onCollapse && onExpand && <Icon name="su-expand-vertical" />}
                        </Fragment>
                    }
                </header>
                <article className={blockStyles.children}>{children}</article>
            </div>
        </section>
    );
}, {
    defaultProps: {
        actions: [],
        expanded: false,
        selected: false,
    },
    setup(self) {
        self.showActionsPopover = false;

        self.setActionsButtonRef = action((ref?: HTMLElement | null | undefined) => {
            self.actionsButtonRef = ref;
        });

        self.handleActionsButtonClick = action(() => {
            self.showActionsPopover = true;
        });

        self.handleActionsPopoverClose = action(() => {
            self.showActionsPopover = false;
        });

        self.handleCollapse = () => {
            const {expanded, onCollapse} = self.props;
            if (expanded && onCollapse) {
                onCollapse();
            }
        };

        self.handleExpand = () => {
            const {expanded, onExpand} = self.props;
            if (!expanded && onExpand) {
                onExpand();
            }
        };

        self.handleTypeChange = (type) => {
            const {onTypeChange} = self.props;

            if (onTypeChange) {
                onTypeChange(type);
            }
        };
    },
    methods: {
        get actions(): Array<ActionConfig> {
            const {onRemove, actions} = this.props;

            // @deprecated
            if (onRemove) {
                log.warn(
                    'The "onRemove" prop of the "Block" component is deprecated since 2.5 and will ' +
                    'be removed. Use the "actions" prop with an appropriate callback instead.'
                );

                return [
                    ...actions,
                    {
                        type: 'button',
                        icon: 'su-trash-alt',
                        label: translate('sulu_admin.delete'),
                        onClick: onRemove,
                    },
                ];
            }

            return actions;
        },
    },
});

decorate(Block, {
    actionsButtonRef: observable,
    showActionsPopover: observable,
    actions: computed,
});

export default Block;
