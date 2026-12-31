import React from 'react';
import {extendable} from '../../compat/extendable';
import croppedTextStyle from './croppedText.scss';

type Props = {
    children: (string | number) | null | undefined,
};

export default extendable(function CroppedText(props: Props) {
    let {children} = props;

    if (!children) {
        return null;
    }

    children = children.toString();

    const index = Math.ceil(children.length / 2);
    const frontText = children.substr(0, index);
    const backText = children.substr(index);

    return (
        <div
            aria-label={children}
            className={croppedTextStyle.croppedText}
            title={children}
        >
            <div aria-hidden={true} className={croppedTextStyle.front}>{frontText}</div>
            <div aria-hidden={true} className={croppedTextStyle.back}><span>{backText}</span></div>
            <div className={croppedTextStyle.whole}>{children}</div>
        </div>
    );
});
