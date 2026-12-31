import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Icon} from 'sulu-admin-bundle/components';
import {htmlToText} from 'sulu-admin-bundle/utils/Html';
import searchResultStyles from './searchResult.scss';

type Props = {
    description: string | null | undefined,
    icon: string | null | undefined,
    image: string | null | undefined,
    index: number,
    locale: string | null | undefined,
    onClick: (index: number) => void,
    resource: string | null | undefined,
    title: string,
};

interface SearchResultSelf {
    handleClick: () => void,
}

export default extendable(function SearchResult(props: Props, self: SearchResultSelf) {
    const {description, icon, image, locale, resource, title} = props;

    return (
        <div className={searchResultStyles.searchResult} onClick={self.handleClick} role="button">
            <div className={searchResultStyles.imageContainer}>
                {image &&
                    <img className={searchResultStyles.image} src={image} />
                }
                {!image && icon &&
                    <div className={searchResultStyles.icon}>
                        <Icon name={icon} />
                    </div>
                }
            </div>
            <div className={searchResultStyles.resultContainer}>
                {resource &&
                    <div className={searchResultStyles.resource}>
                        {resource}
                    </div>
                }
                <div className={searchResultStyles.titleContainer}>
                    <div className={searchResultStyles.title}>
                        {title}
                    </div>
                    {locale && <div className={searchResultStyles.locale}> ({locale})</div>}
                </div>
                {description &&
                    <div className={searchResultStyles.description}>
                        {htmlToText(description)}
                    </div>
                }
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleClick = () => {
            const {index, onClick} = self.props;
            onClick(index);
        };
    },
});
