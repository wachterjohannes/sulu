import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import characterCounterStyles from './characterCounter.scss';

type Props = {
    max: number,
    value: string | null | undefined | number,
};

export default extendable(function CharacterCounter(props: Props) {
    const {max, value} = props;
    const charactersLeft = max - (value ? value.toString().length : 0);

    const charactersLeftLabelClass = classNames(
        characterCounterStyles.characterCounter,
        {
            [characterCounterStyles.exceeded]: charactersLeft && charactersLeft < 0,
        }
    );

    return (
        <label className={charactersLeftLabelClass}>
            {charactersLeft + ' ' + translate('sulu_admin.characters_left')}
        </label>
    );
}, {
    alwaysRenders: true,
});
