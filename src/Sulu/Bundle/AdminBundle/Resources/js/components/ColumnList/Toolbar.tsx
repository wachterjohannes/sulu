import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import ToolbarDropdown from './ToolbarDropdown';
import ToolbarButton from './ToolbarButton';
import toolbarStyles from './toolbar.scss';
import type {ToolbarItemConfig} from './types';

type Props = {
    toolbarItems: Array<ToolbarItemConfig>,
    toolbarRef?: (arg0?: HTMLDivElement | null | undefined) => void,
};

const Toolbar = extendable(function Toolbar(props: Props, self) {
    const {toolbarItems} = props;

    return (
        <div
            className={toolbarStyles.toolbar}
            ref={self.setToolbarRef}
        >
            {self.renderToolbarItems(toolbarItems)}
        </div>
    );
}, {
    defaultProps: {
        toolbarItems: [],
    },
    setup(self) {
        self.setToolbarRef = action((ref?: HTMLDivElement | null | undefined) => {
            const {toolbarRef} = self.props;

            if (toolbarRef) {
                toolbarRef(ref);
            }
        });

        self.renderToolbarItems = (toolbarItems: Array<ToolbarItemConfig>): Array<any> => {
            return toolbarItems.map((toolbarItemConfig: ToolbarItemConfig, index: number) => {
                const {type} = toolbarItemConfig;

                switch (type) {
                    case 'dropdown':
                        return <ToolbarDropdown {...toolbarItemConfig} key={index} />;
                    case 'button':
                        return <ToolbarButton {...toolbarItemConfig} key={index} />;
                    default:
                        throw new Error('Unknown toolbar item type given: "' + type + '"');
                }
            });
        };
    },
});

decorate(Toolbar, {
    toolbar: observable,
});

export default Toolbar;
