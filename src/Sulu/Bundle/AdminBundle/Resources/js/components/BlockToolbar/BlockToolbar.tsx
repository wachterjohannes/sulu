import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Checkbox from '../Checkbox';
import {translate} from '../../utils';
import Icon from '../Icon';
import Tooltip from '../Tooltip';
import blockToolbarStyles from './blockToolbar.scss';
import type {BlockToolbarMode} from './types';

type Props = {
    actions: Array<{
        handleClick: () => void,
        icon: string,
        label: string,
    }>,
    allSelected: boolean,
    mode: BlockToolbarMode,
    onCancel?: () => void,
    onSelectAll?: () => void,
    onUnselectAll?: () => void,
    selectedCount: any,
};

export default extendable(function BlockToolbar(props: Props, self) {
    const {
        actions,
        allSelected,
        selectedCount,
        mode,
    } = props;

    return (
        <section className={classNames(blockToolbarStyles.container, blockToolbarStyles[mode])}>
            <div className={blockToolbarStyles.divide}>
                <div className={blockToolbarStyles.selected}>
                    {translate('sulu_admin.%count%_selected', {count: selectedCount})}
                </div>

                <div>
                    <Checkbox
                        checked={allSelected}
                        onChange={self.handleChangeSelectAll}
                        size="small"
                    >
                        {translate('sulu_admin.select_all')}
                    </Checkbox>
                </div>
            </div>

            <div className={blockToolbarStyles.divide}>
                <div className={blockToolbarStyles.actionList}>
                    {actions.map((action) => (
                        <Tooltip key={action.label} label={action.label}>
                            <button
                                aria-label={action.label}
                                className={classNames(blockToolbarStyles.actionButton, {
                                    [blockToolbarStyles.actionButtonDisabled]: selectedCount === 0,
                                })}
                                disabled={selectedCount === 0}
                                onClick={action.handleClick}
                                type="button"
                            >
                                <Icon
                                    className={blockToolbarStyles.actionButtonIcon}
                                    name={action.icon}
                                />
                            </button>
                        </Tooltip>
                    ))}
                </div>

                <div>
                    <button
                        className={blockToolbarStyles.cancelButton}
                        onClick={self.handleCancel}
                        type="button"
                    >
                        <Icon
                            className={blockToolbarStyles.cancelButtonIcon}
                            name="su-cancel"
                        />

                        {translate('sulu_admin.cancel')}
                    </button>
                </div>
            </div>
        </section>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        actions: [],
        allSelected: false,
        mode: 'static',
        selectedCount: 0,
    },
    setup(self) {
        self.handleChangeSelectAll = () => {
            const {onSelectAll, onUnselectAll, allSelected} = self.props;

            if (onSelectAll && !allSelected) {
                onSelectAll();
            } else if (onUnselectAll && allSelected) {
                onUnselectAll();
            }
        };

        self.handleCancel = () => {
            const {onCancel} = self.props;

            if (onCancel) {
                onCancel();
            }
        };
    },
});
