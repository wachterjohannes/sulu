import React from 'react';
import {extendable} from '../../../compat/extendable';
import FlatStructureStrategy from '../structureStrategies/FlatStructureStrategy';
import DefaultLoadingStrategy from '../loadingStrategies/DefaultLoadingStrategy';
import IconCard from '../../../components/IconCard/IconCard';
import iconAdapterStyle from './iconAdapter.scss';
import AbstractAdapter, {inherit} from './AbstractAdapter';
import type {ReactNode} from 'react';
import type {ListAdapterProps} from '../types';

interface IconAdapterSelf {
    handleClick: (iconId: string) => void,
    renderIcon(icon: { content: string, id: string }): ReactNode,
}

export default inherit(extendable(function IconAdapter(props: ListAdapterProps, self: IconAdapterSelf) {
    const {
        data,
    } = props;

    return (
        <div className={iconAdapterStyle.iconCards}>
            {data.map((icon) => self.renderIcon(icon))}
        </div>
    );
}, {
    setup(self) {
        self.handleClick = (iconId: string) => {
            const {onItemSelectionChange} = self.props;

            if (onItemSelectionChange) {
                onItemSelectionChange(iconId, !self.props.selections.includes(iconId));
            }
        };
    },
    methods: {
        renderIcon(icon: { content: string, id: string }) {
            const id = icon.id;
            const {
                selections,
            } = this.props;

            return (
                <IconCard
                    content={icon.content}
                    id={id}
                    isSelected={selections.includes(id)}
                    key={id}
                    onClick={this.handleClick}
                />
            );
        },
    },
    statics: {
        LoadingStrategy: DefaultLoadingStrategy,
        StructureStrategy: FlatStructureStrategy,
        icon: 'su-magic',
    },
}), AbstractAdapter);
