import {Command} from '@ckeditor/ckeditor5-core';
import {findModelItemInSelection} from './utils';
import type {Editor} from '@ckeditor/ckeditor5-core';

export default class ExternalUnlinkCommand extends Command {
    attributesToRemove: Array<string>;

    constructor(editor: Editor, attributeToRemove: Array<string>) {
        super(editor);

        this.attributesToRemove = attributeToRemove;
    }

    execute() {
        this.editor.model.change((writer) => {
            const textNode = findModelItemInSelection(this.editor);

            this.attributesToRemove.forEach((attributeToRemove) => {
                writer.removeAttribute(attributeToRemove, textNode);
            });
        });
    }
}
