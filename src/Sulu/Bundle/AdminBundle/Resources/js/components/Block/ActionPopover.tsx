import React from 'react';
import {extendable} from '../../compat/extendable';
import {Menu, Popover} from '..';
import ActionPopoverItem from './ActionPopoverItem';
import type {ActionConfig} from './types';

type Props = {
    actions: Array<ActionConfig>,
    anchorElement: HTMLElement | null | undefined,
    onClose: () => void,
    open: boolean,
};

export default extendable(function ActionPopover(props: Props, self) {
    const {
        open,
        onClose,
        anchorElement,
    } = props;

    return (
        <Popover
            anchorElement={anchorElement}
            onClose={onClose}
            open={open}
            verticalOffset={5}
        >
            {(setPopoverRef, popoverStyle) => (
                <Menu
                    menuRef={setPopoverRef}
                    style={popoverStyle}
                >
                    {props.actions.map((action, index) => {
                        if (action.type === 'divider') {
                            return <Menu.Divider key={index} />;
                        }

                        return (
                            <ActionPopoverItem
                                icon={action.icon}
                                index={index}
                                key={index}
                                label={action.label}
                                onClick={self.handleActionClick}
                            />
                        );
                    })}
                </Menu>
            )}
        </Popover>
    );
}, {
    setup(self) {
        self.handleActionClick = (index: number) => {
            const {actions, onClose} = self.props;
            const action = actions[index];

            if (action.type === 'divider') {
                throw new Error('Divider actions cannot be clicked! This should not happen and is likely a bug.');
            }

            action.onClick();
            onClose();
        };
    },
});
