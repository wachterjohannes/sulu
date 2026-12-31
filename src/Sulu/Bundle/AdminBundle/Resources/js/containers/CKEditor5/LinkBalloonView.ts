import {ButtonView, View} from '@ckeditor/ckeditor5-ui';
import editIcon from './edit.svg';
import unlinkIcon from './unlink.svg';
import type {Locale} from '@ckeditor/ckeditor5-utils';

export default class LinkBalloonView extends View {
    href: string | undefined;

    constructor(locale: Locale, hasPreview: boolean = false) {
        super(locale);

        const children: Array<View> = [];

        if (hasPreview) {
            const previewButtonView = new ButtonView(this.locale);

            previewButtonView.set({
                class: 'ck-preview-button',
                withText: true,
            });

            previewButtonView.extendTemplate({
                attributes: {
                    href: this.bindTemplate.to('href'),
                    target: '_blank',
                },
            });

            previewButtonView.bind('label').to(this, 'href');

            const {template} = previewButtonView;
            if (template) {
                template.tag = 'a';
                template.eventListeners = {};
            }

            children.push(previewButtonView);
        }

        const editButtonView = new ButtonView(this.locale);
        editButtonView.set({icon: editIcon});
        editButtonView.delegate('execute').to(this, 'link');
        children.push(editButtonView);

        const unlinkButtonView = new ButtonView(this.locale);
        unlinkButtonView.set({icon: unlinkIcon});
        unlinkButtonView.delegate('execute').to(this, 'unlink');
        children.push(unlinkButtonView);

        this.setTemplate({
            tag: 'div',
            children,
        });
    }
}
