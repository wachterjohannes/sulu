import React from 'react';
import log from 'loglevel';
import classNames from 'classnames';
import Icon from '../../../components/Icon';
import iconFieldTransformerStyles from './iconFieldTransformer.scss';
import type {FieldTransformer} from '../types';
import type {ReactNode} from 'react';

export type Skin = 'default' | 'dark';

export default class IconFieldTransformer implements FieldTransformer {
    transform(value: any, parameters: { [key: string]: any }): ReactNode {
        if (!value) {
            return value;
        }

        const {
            mapping,
            default: defaultIcon,
            skin = 'default',
        }: {
            default?: Record<string, any> | string,
            mapping?: Record<string, any>,
            skin?: Skin,
        } = parameters;

        if (!mapping) {
            return value;
        }

        if (typeof mapping !== 'object') {
            log.error('Transformer parameter "mapping" needs to be of type collection.');

            return null;
        }

        let iconConfig = mapping[value];
        if (!iconConfig) {
            if (!defaultIcon) {
                log.warn(
                    `There was no icon specified in the "mapping" transformer parameter for the value "${value}".`
                );

                return value;
            }

            if (typeof defaultIcon !== 'string' && typeof defaultIcon !== 'object') {
                log.warn(
                    'Transformer parameter "default" needs to be of type string or collection, ' +
                    `${typeof defaultIcon} given.`
                );

                return value;
            }

            iconConfig = defaultIcon;
        }

        if (skin && typeof skin !== 'string') {
            log.error(`Transformer parameter "skin" needs to be of type string, ${typeof skin} given.`);

            return null;
        }

        if (typeof iconConfig === 'object') {
            return this.transformObjectConfig(value, iconConfig, skin);
        }

        if (typeof iconConfig === 'string') {
            return this.transformStringConfig(iconConfig, skin);
        }

        log.error(`Transformer parameter "mapping/${value}" needs to be either of type string or collection.`);

        return null;
    }

    transformObjectConfig(value: any, iconConfig: Record<string, any>, skin: Skin): ReactNode {
        const {icon, color} = iconConfig;

        if (!icon || typeof icon !== 'string') {
            log.error(`Transformer parameter "mapping/${value}/icon" needs to be of type string.`);

            return null;
        }

        if (color !== undefined && typeof color !== 'string') {
            log.error(`Transformer parameter "mapping/${value}/color" needs to be of type string.`);

            return null;
        }

        const style: {color?: string} = {};

        if (color) {
            style.color = color;
        }

        return (
            <Icon className={this.getClassName(skin)} name={icon} style={style} />
        );
    }

    transformStringConfig(iconConfig: string, skin: Skin): ReactNode {
        return (
            <Icon className={this.getClassName(skin)} name={iconConfig} />
        );
    }

    getClassName(skin: Skin): string {
        return classNames(
            iconFieldTransformerStyles.listIcon,
            iconFieldTransformerStyles[skin]
        );
    }
}
