import {action} from 'mobx';
import {translate} from '../../../utils/Translator';
import AbstractListToolbarAction from './AbstractListToolbarAction';
import type {ToolbarItemConfig} from '../../../containers/Toolbar/types';

export default class AddToolbarAction extends AbstractListToolbarAction {
    getToolbarItemConfig(): ToolbarItemConfig<any> {
        return {
            icon: 'su-plus-circle',
            label: translate('sulu_admin.add'),
            onClick: action(this.list.addItem),
            type: 'button',
        };
    }
}
