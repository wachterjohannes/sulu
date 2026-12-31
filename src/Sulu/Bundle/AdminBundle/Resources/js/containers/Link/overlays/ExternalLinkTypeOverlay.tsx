import React, {Fragment} from 'react';
import {action, extendObservable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import Dialog from '../../../components/Dialog';
import Form from '../../../components/Form';
import Input from '../../../components/Input';
import SingleSelect from '../../../components/SingleSelect';
import Toggler from '../../../components/Toggler';
import TextArea from '../../../components/TextArea';
import Url from '../../../components/Url';
import {translate} from '../../../utils';
import type {LinkTypeOverlayProps} from '../types';

type Self = {
    callUrlChange: () => void,
    handleHrefChange: (href?: string | null | undefined) => void,
    handleMailBodyBlur: () => void,
    handleMailBodyChange: (mailBody?: string | null | undefined) => void,
    handleMailSubjectBlur: () => void,
    handleMailSubjectChange: (mailSubject?: string | null | undefined) => void,
    handleProtocolChange: (protocol?: string | null | undefined) => void,
    handleRelNoFollowChange: (noFollow: boolean) => void,
    handleUrlBlur: () => void,
    href: string | null | undefined,
    isRelNoFollow: boolean,
    mailBody: string | null | undefined,
    mailSubject: string | null | undefined,
    props: LinkTypeOverlayProps,
    protocol: string | null | undefined,
    updateUrl: () => void,
};

export default extendable(function ExternalLinkTypeOverlay(props: LinkTypeOverlayProps, self: Self) {
    const {
        onCancel,
        onConfirm,
        onTargetChange,
        onTitleChange,
        onRelChange,
        open,
        target,
        title,
        href,
        options,
    } = props;

    const targets = options?.targets || ['_blank', '_self', '_parent', '_top'];

    return (
        <Dialog
            cancelText={translate('sulu_admin.cancel')}
            confirmDisabled={!href}
            confirmText={translate('sulu_admin.confirm')}
            onCancel={onCancel}
            onConfirm={onConfirm}
            open={open}
            title={translate('sulu_admin.link')}
        >
            <Form>
                <Form.Field label={translate('sulu_admin.link_url')} required={true}>
                    <Url
                        defaultProtocol="https://"
                        onBlur={self.handleUrlBlur}
                        onChange={self.handleHrefChange}
                        onProtocolChange={self.handleProtocolChange}
                        valid={true}
                        value={self.href}
                    />
                </Form.Field>

                {self.protocol && self.protocol !== 'mailto:' && onTargetChange
                    && <Form.Field label={translate('sulu_admin.link_target')} required={true}>
                        <SingleSelect onChange={onTargetChange} value={target}>
                            {targets.map((targetValue) => (
                                <SingleSelect.Option key={targetValue} value={targetValue}>
                                    {translate(`sulu_admin.link_target${targetValue}`)}
                                </SingleSelect.Option>
                            ))}
                        </SingleSelect>
                    </Form.Field>
                }

                {self.protocol && self.protocol === 'mailto:'
                    && <Fragment>
                        <Form.Field label={translate('sulu_admin.mail_subject')}>
                            <Input
                                onBlur={self.handleMailSubjectBlur}
                                onChange={self.handleMailSubjectChange}
                                value={self.mailSubject}
                            />
                        </Form.Field>
                        <Form.Field label={translate('sulu_admin.mail_body')}>
                            <TextArea
                                onBlur={self.handleMailBodyBlur}
                                onChange={self.handleMailBodyChange}
                                value={self.mailBody}
                            />
                        </Form.Field>
                    </Fragment>
                }

                {onTitleChange
                    && <Form.Field label={translate('sulu_admin.link_title')}>
                        <Input onChange={onTitleChange} value={title} />
                    </Form.Field>
                }

                {onRelChange
                    && <Form.Field>
                        <Toggler checked={self.isRelNoFollow} onChange={self.handleRelNoFollowChange}>
                            {translate('sulu_admin.no_follow')}
                        </Toggler>
                    </Form.Field>
                }
            </Form>
        </Dialog>
    );
}, {
    methods: {
        componentDidUpdate(prevProps: LinkTypeOverlayProps) {
            if (prevProps.open === false && this.props.open === true) {
                this.updateUrl();
            }
        },

        updateUrl: action(function(this: Self) {
            const {
                href,
            } = this.props;

            if (!href) {
                this.href = undefined;

                return;
            }

            if (typeof href === 'string' && href.startsWith('mailto:')) {
                const urlParts = href.split('?');
                const urlParameters = new URLSearchParams(urlParts[1]);
                const mailSubject = urlParameters.get('subject');
                const mailBody = urlParameters.get('body');

                this.href = urlParts[0];
                this.mailSubject = mailSubject ? mailSubject : undefined;
                this.mailBody = mailBody ? mailBody : undefined;

                return;
            }

            this.href = String(href);
            this.mailSubject = undefined;
            this.mailBody = undefined;
        }),

        get isRelNoFollow(): boolean {
            const {
                rel,
            } = this.props;

            if (!rel) {
                return false;
            }

            return rel.toLowerCase().includes('nofollow');
        },
    },
    setup(self) {
        extendObservable(self, {
            protocol: undefined,
            href: undefined,
            mailSubject: undefined,
            mailBody: undefined,
        });

        self.callUrlChange = () => {
            const {
                onTargetChange, onHrefChange,
            } = self.props;
            const {
                mailBody, mailSubject, href,
            } = self;

            if (!href) {
                onHrefChange(undefined);

                return;
            }

            const urlParameters = new URLSearchParams();

            if (href.startsWith('mailto:')) {
                if (onTargetChange) {
                    onTargetChange('_self');
                }

                if (mailSubject) {
                    urlParameters.set('subject', mailSubject);
                }

                if (mailBody) {
                    urlParameters.set('body', mailBody);
                }
            }

            onHrefChange(
                href + (
                    Array.from(urlParameters).length > 0
                        // Replacing value is required, because Apple Mail does not seem to understand it otherwise
                        ? '?' + urlParameters.toString().replace(/\+/g, '%20')
                        : ''
                )
            );
        };

        self.handleUrlBlur = self.callUrlChange;

        self.handleHrefChange = action((href?: string | null | undefined) => {
            self.href = href;
        });

        self.handleMailSubjectBlur = self.callUrlChange;

        self.handleProtocolChange = action((protocol?: string | null | undefined) => {
            self.protocol = protocol;
        });

        self.handleMailSubjectChange = action((mailSubject?: string | null | undefined) => {
            self.mailSubject = mailSubject;
        });

        self.handleMailBodyBlur = self.callUrlChange;

        self.handleMailBodyChange = action((mailBody?: string | null | undefined) => {
            self.mailBody = mailBody;
        });

        self.handleRelNoFollowChange = (noFollow: boolean) => {
            const {
                onRelChange,
                rel,
            } = self.props;

            if (!onRelChange) {
                return;
            }

            let rels = (rel || '').toLowerCase().trim().split(' ').map((v) => v.trim()).filter((v) => !!v);

            if (noFollow && !rels.includes('nofollow')) {
                rels = [...rels, 'nofollow'];
            } else if (!noFollow && rels.includes('nofollow')) {
                rels = rels.filter((v) => v !== 'nofollow');
            }

            const newRel = rels.join(' ') || undefined;

            if (rel !== newRel) {
                onRelChange(newRel);
            }
        };

        self.updateUrl();
    },
});
