import type {ChangeEvent, DragEvent, HTMLAttributes, InputHTMLAttributes, Ref} from 'react';

export type FileError = {
    code: 'file-invalid-type' | 'file-too-large' | 'file-too-small' | 'too-many-files',
    message: string,
};

export type FileRejection = {
    errors: Array<FileError>,
    file: File,
};

export type DropEvent = DragEvent<HTMLElement> | ChangeEvent<HTMLInputElement>;

export type DropzoneProps = {
    /** MIME types with their file extensions, e.g. {'image/*': ['.png']} */
    accept?: Record<string, Array<string>>,
    disabled?: boolean,
    /** Limits the files if "multiple" is set, 0 means no limit */
    maxFiles?: number,
    maxSize?: number | null,
    minSize?: number | null,
    multiple?: boolean,
    noClick?: boolean,
    noDrag?: boolean,
    noKeyboard?: boolean,
    onDragEnter?: (event: DragEvent<HTMLElement>) => void,
    onDragLeave?: (event: DragEvent<HTMLElement>) => void,
    onDrop?: (acceptedFiles: Array<File>, fileRejections: Array<FileRejection>, event: DropEvent) => void,
    onDropAccepted?: (files: Array<File>, event: DropEvent) => void,
    onDropRejected?: (fileRejections: Array<FileRejection>, event: DropEvent) => void,
};

export type DropzoneState = {
    getInputProps: () => InputHTMLAttributes<HTMLInputElement> & {ref: Ref<HTMLInputElement>},
    getRootProps: (props?: HTMLAttributes<any>) => HTMLAttributes<any> & {ref: Ref<any>},
    open: () => void,
};
