import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import Button from 'sulu-admin-bundle/components/Button';
import DropdownButton from 'sulu-admin-bundle/components/DropdownButton';
import {translate} from 'sulu-admin-bundle/utils/Translator';

type Props = {
    className?: string,
    disabled: boolean,
    locale: string,
    resourceId: string | number | null | undefined,
    resourceKey: string | null | undefined,
    url: string,
    webspaces: Array<string>,
};

type Self = {
    handleOpen: (webspace: string) => void,
    props: Props,
};

export default extendable(function ResourceLocatorOpenUrl(props: Props, self: Self) {
    const {className, disabled, resourceId, resourceKey, webspaces} = props;
    const label = translate('sulu_admin.open_url');

    if (disabled || !resourceId || !resourceKey || webspaces.length === 0) {
        return <Button className={className} disabled={true} icon="su-link" skin="link">{label}</Button>;
    }

    if (webspaces.length === 1) {
        return (
            <Button
                className={className}
                icon="su-link"
                onClick={self.handleOpen}
                skin="link"
                value={webspaces[0]}
            >
                {label}
            </Button>
        );
    }

    return (
        <DropdownButton className={className} icon="su-link" label={label} skin="link">
            {webspaces.map((webspace) => (
                <DropdownButton.Item key={webspace} onClick={self.handleOpen} value={webspace}>
                    {webspace}
                </DropdownButton.Item>
            ))}
        </DropdownButton>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleOpen = (webspace: string) => {
            const {locale, resourceId, resourceKey, url} = self.props;

            if (!resourceId || !resourceKey) {
                return;
            }

            // the endpoint redirects to the url of the webspace
            const query = new URLSearchParams({locale, resourceId: String(resourceId), resourceKey, webspace});
            window.open(url + '?' + query.toString(), '_blank', 'noopener');
        };
    },
});
