import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MimeTypeIndicator} from 'sulu-media-bundle/components';
import {SingleMediaSelectionOverlay} from 'sulu-media-bundle/containers';
import {Button, Icon, Input} from 'sulu-admin-bundle/components';
import {TextEditor} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils';
import {htmlToText} from 'sulu-admin-bundle/utils/Html';
import teaserProviderRegistry from './registries/teaserProviderRegistry';
import itemStyles from './item.scss';
import type {IObservableValue} from 'mobx';
import type {ReactNode} from 'react';
import type {TeaserItem} from './types';

type Props = {
    description: string | null | undefined,
    edited: boolean | null | undefined,
    editing: boolean,
    id: number | string,
    locale: IObservableValue<string>,
    mediaId: number | null | undefined,
    onApply: (item: TeaserItem) => void,
    onCancel: (type: string, id: number | string) => void,
    title: string | null | undefined,
    type: string,
};

type Self = {
    title: string | null | undefined,
    description: string | null | undefined,
    mediaId: number | null | undefined,
    mediaOverlayOpen: boolean,
    setStateFromProps(): void,
    handleMediaClick: () => void,
    handleMediaConfirm: (media: Record<string, any>) => void,
    handleMediaOverlayClose: () => void,
    handleTitleChange: (title?: string | null | undefined) => void,
    handleDescriptionChange: (description?: string | null | undefined) => void,
    handleCancel: () => void,
    handleReset: () => void,
    handleApply: () => void,
};

const TeaserItemComponent = extendable(function Item({edited, editing, locale, type}: Props, self: Self): ReactNode {
    const {mediaUrl} = TeaserItemComponent;

    return (
        editing
            ? <Fragment>
                <div className={itemStyles.editForm}>
                    <div className={itemStyles.form}>
                        <div className={itemStyles.mediaColumn}>
                            {mediaUrl &&
                                <button
                                    className={itemStyles.mediaButton}
                                    onClick={self.handleMediaClick}
                                    type="button"
                                >
                                    {self.mediaId
                                        ? <img src={mediaUrl.replace(':id', self.mediaId.toString())} />
                                        : <MimeTypeIndicator iconSize={16} mimeType="image" />
                                    }
                                    <Icon className={itemStyles.mediaButtonIcon} name="su-pen" />
                                </button>
                            }
                        </div>
                        <div className={itemStyles.formColumn}>
                            <div className={itemStyles.titleInput}>
                                <Input onChange={self.handleTitleChange} value={self.title} />
                            </div>
                            <div className={itemStyles.descriptionTextArea}>
                                <TextEditor
                                    adapter="ckeditor5"
                                    locale={locale}
                                    onChange={self.handleDescriptionChange}
                                    value={self.description}
                                />
                            </div>
                            <div className={itemStyles.buttons}>
                                <Button icon="su-sync" onClick={self.handleReset} skin="link">
                                    {translate('sulu_admin.reset')}
                                </Button>
                                <div className={itemStyles.actions}>
                                    <Button onClick={self.handleCancel}>{translate('sulu_admin.cancel')}</Button>
                                    <Button onClick={self.handleApply} skin="primary">
                                        {translate('sulu_admin.apply')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <SingleMediaSelectionOverlay
                    locale={locale}
                    onClose={self.handleMediaOverlayClose}
                    onConfirm={self.handleMediaConfirm}
                    open={self.mediaOverlayOpen}
                />
            </Fragment>
            : <div className={itemStyles.item}>
                <div className={itemStyles.media}>
                    {mediaUrl && self.mediaId && <img src={mediaUrl.replace(':id', self.mediaId.toString())} />}
                </div>
                <div className={itemStyles.content}>
                    <p className={itemStyles.title}>{self.title}</p>
                    <p className={itemStyles.description}>
                        {self.description && htmlToText(self.description)}
                    </p>
                </div>
                <p className={itemStyles.type}>
                    {teaserProviderRegistry.get(type).title}
                    {edited && ' (' + translate('sulu_page.edited') + ')'}
                </p>
            </div>
    );
}, {
    statics: {
        mediaUrl: undefined as string | null | undefined,
    },
    setup(self) {
        self.handleMediaClick = action(() => {
            self.mediaOverlayOpen = true;
        });

        self.handleMediaConfirm = action((media) => {
            self.mediaId = media.id;
            self.mediaOverlayOpen = false;
        });

        self.handleMediaOverlayClose = action(() => {
            self.mediaOverlayOpen = false;
        });

        self.handleTitleChange = action((title) => {
            self.title = title;
        });

        self.handleDescriptionChange = action((description) => {
            self.description = description;
        });

        self.handleCancel = () => {
            const {id, onCancel, type} = self.props;

            onCancel(type, id);
        };

        self.handleReset = () => {
            const {id, onApply, type} = self.props;

            onApply({id, type});
        };

        self.handleApply = () => {
            const {id, onApply, type} = self.props;

            onApply({description: self.description, id, mediaId: self.mediaId, title: self.title, type});
        };
    },
    methods: {
        title: undefined,
        description: undefined,
        mediaId: undefined,
        mediaOverlayOpen: false,

        componentDidMount() {
            this.setStateFromProps();
        },

        componentDidUpdate(prevProps: Props) {
            if (prevProps.title !== this.props.title
                || prevProps.description !== this.props.description
                || prevProps.mediaId !== this.props.mediaId
                || prevProps.editing && !this.props.editing
            ) {
                this.setStateFromProps();
            }
        },

        setStateFromProps: action(function(this: Self & {props: Props}) {
            const {description, mediaId, title} = this.props;

            this.title = title;
            this.description = description;
            this.mediaId = mediaId;
        }),
    },
});

decorate(TeaserItemComponent, {
    title: observable,
    description: observable,
    mediaId: observable,
    mediaOverlayOpen: observable,
});

export default TeaserItemComponent;
