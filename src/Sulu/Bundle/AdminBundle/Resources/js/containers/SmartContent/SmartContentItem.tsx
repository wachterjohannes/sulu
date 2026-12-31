import React from 'react';
import {extendable} from '../../compat/extendable';
import CroppedText from '../../components/CroppedText';
import PublishIndicator from '../../components/PublishIndicator';
import smartContentItemStyles from './smartContentItem.scss';

type Props = {
    item: Record<string, any>,
};

export default extendable(function SmartContentItem(props: Props) {
    const {
        id,
        image,
        title,
        publishedState,
        published,
        ...rest
    } = props.item;

    return (
        <div className={smartContentItemStyles.smartContentItem}>
            {image &&
                <div className={smartContentItemStyles.image}>
                    <img src={image} />
                </div>
            }
            <div className={smartContentItemStyles.title}>
                {(publishedState !== undefined || published !== undefined) && !(publishedState && published) &&
                    <div className={smartContentItemStyles.publishIndicator}>
                        <PublishIndicator
                            draft={!publishedState}
                            published={!!published}
                        />
                    </div>
                }
                <CroppedText>{title}</CroppedText>
            </div>
            {Object.keys(rest).map((key) => (
                <div className={smartContentItemStyles.column} key={key}>
                    <CroppedText>{rest[key]}</CroppedText>
                </div>
            ))}
        </div>
    );
}, {
    alwaysRenders: true,
});
