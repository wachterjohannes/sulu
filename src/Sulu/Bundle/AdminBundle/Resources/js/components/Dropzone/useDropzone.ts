import {useEffect, useRef} from 'react';
import {getAcceptAttribute, getDroppedFiles, validateFiles} from './files';
import type {CSSProperties, DragEvent, KeyboardEvent, SyntheticEvent} from 'react';
import type {DropEvent, DropzoneProps, DropzoneState} from './types';

const INPUT_STYLE: CSSProperties = {
    border: 0,
    clip: 'rect(0, 0, 0, 0)',
    clipPath: 'inset(50%)',
    height: '1px',
    margin: '0 -1px -1px 0',
    overflow: 'hidden',
    padding: 0,
    position: 'absolute',
    width: '1px',
    whiteSpace: 'nowrap',
};

const hasFiles = (event: DropEvent) => 'dataTransfer' in event && event.dataTransfer
    ? Array.from(event.dataTransfer.types).some((type) => type === 'Files' || type === 'application/x-moz-file')
    : !!(event.target as HTMLInputElement).files;

// eslint-disable-next-line no-console
const logError = (error: unknown) => console.error(error);

/**
 * Lets the user drop files on an element or choose them in the file dialog of the browser, replaces "react-dropzone".
 */
export default function useDropzone(props: DropzoneProps): DropzoneState {
    const {accept, disabled, multiple = true, noClick, noDrag, noKeyboard, onDragEnter, onDragLeave} = props;
    const rootRef = useRef<HTMLElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    // dragenter and dragleave are also fired for every child
    const dragTargetsRef = useRef<Array<EventTarget>>([]);
    const acceptAttribute = getAcceptAttribute(accept);

    // files which miss the dropzone must not be opened by the browser
    useEffect(() => {
        const handleDocumentDragOver = (event: Event) => event.preventDefault();
        const handleDocumentDrop = (event: Event) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                event.preventDefault();
                dragTargetsRef.current = [];
            }
        };

        document.addEventListener('dragover', handleDocumentDragOver);
        document.addEventListener('drop', handleDocumentDrop);

        return () => {
            document.removeEventListener('dragover', handleDocumentDragOver);
            document.removeEventListener('drop', handleDocumentDrop);
        };
    }, []);

    const open = () => {
        const input = inputRef.current;
        if (!disabled && input) {
            // choosing the same file again has to fire another change event
            input.value = '';
            input.click();
        }
    };

    const handleDrop = async(event: DropEvent) => {
        event.preventDefault();
        dragTargetsRef.current = [];

        if (!hasFiles(event)) {
            return;
        }

        try {
            const files = await ('dataTransfer' in event && event.dataTransfer
                ? getDroppedFiles(event.dataTransfer)
                : Array.from((event.target as HTMLInputElement).files || []));

            if (event.isPropagationStopped()) {
                return;
            }

            const [acceptedFiles, fileRejections] = validateFiles(files, props, acceptAttribute);

            props.onDrop?.(acceptedFiles, fileRejections, event);
            if (fileRejections.length) {
                props.onDropRejected?.(fileRejections, event);
            }
            if (acceptedFiles.length) {
                props.onDropAccepted?.(acceptedFiles, event);
            }
        } catch (error) {
            logError(error);
        }
    };

    const handleDragEnter = (event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        dragTargetsRef.current.push(event.target);

        if (!hasFiles(event)) {
            return;
        }

        // waits for the handlers of the parents, which can stop the propagation
        Promise.resolve().then(() => {
            if (!event.isPropagationStopped()) {
                onDragEnter?.(event);
            }
        }).catch(logError);
    };

    const handleDragOver = (event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        if (hasFiles(event) && event.dataTransfer) {
            event.dataTransfer.dropEffect = 'copy';
        }
    };

    const handleDragLeave = (event: DragEvent<HTMLElement>) => {
        event.preventDefault();

        // Firefox can fire the events multiple times for the same element, therefore only one of them is removed
        const targets = dragTargetsRef.current.filter((target) => rootRef.current?.contains(target as Node));
        const index = targets.indexOf(event.target);
        if (index !== -1) {
            targets.splice(index, 1);
        }
        dragTargetsRef.current = targets;

        if (!targets.length && hasFiles(event)) {
            onDragLeave?.(event);
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.target === rootRef.current && (event.key === ' ' || event.key === 'Enter')) {
            event.preventDefault();
            open();
        }
    };

    return {
        getInputProps: () => ({
            accept: acceptAttribute,
            multiple,
            onChange: disabled ? undefined : handleDrop,
            // the click of "open" must not open the dialog again
            onClick: disabled ? undefined : (event: SyntheticEvent) => event.stopPropagation(),
            ref: inputRef,
            style: INPUT_STYLE,
            tabIndex: -1,
            type: 'file',
        }),
        getRootProps: (rootProps) => ({
            role: 'presentation',
            ...!disabled && {
                onClick: noClick ? undefined : open,
                ...!noDrag && {
                    onDragEnter: handleDragEnter,
                    onDragLeave: handleDragLeave,
                    onDragOver: handleDragOver,
                    onDrop: handleDrop,
                },
                ...!noKeyboard && {onKeyDown: handleKeyDown, tabIndex: 0},
            },
            ref: rootRef,
            ...rootProps,
        }),
        open,
    };
}
