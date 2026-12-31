import React from 'react';
import {extendable} from '../../compat/extendable';
import Button from '../Button';
import {useDropzone} from '../Dropzone';
import type {ReactNode} from 'react';
import type {ButtonSkin} from '../Button';

type Props = {
    accept?: string,
    children?: ReactNode,
    disabled: boolean,
    icon?: string,
    onUpload: (file: File) => void,
    skin?: ButtonSkin,
};

interface FileUploadButtonSelf {
    handleDrop: (files: Array<File>) => void,
}

export default extendable(function FileUploadButton(
    {accept, children, disabled, icon, skin}: Props,
    self: FileUploadButtonSelf
) {
    const {getInputProps, getRootProps} = useDropzone({
        accept: accept ? {[accept]: []} : undefined,
        onDrop: self.handleDrop,
    });

    return (
        <div {...getRootProps()}>
            <Button disabled={disabled} icon={icon} skin={skin}>
                {children}
            </Button>
            <input {...getInputProps()} />
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        accept: undefined,
        disabled: false,
        icon: undefined,
        skin: undefined,
    },
    setup(self) {
        self.handleDrop = (files) => self.props.onUpload(files[0]);
    },
    usesHooks: true,
});
