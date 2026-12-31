import {act, createEvent, fireEvent, render, screen, waitFor} from '@testing-library/react';
import React, {createRef} from 'react';
import userEvent from '@testing-library/user-event';
import Dropzone from '../Dropzone';
import type {Ref} from 'react';
import type {DropzoneProps} from '../types';

const png = new File(['image'], 'image.png', {type: 'image/png'});
const json = new File(['{}'], 'data.json', {type: 'application/json'});

function renderDropzone(props: DropzoneProps & {ref?: Ref<InstanceType<typeof Dropzone>>} = {}) {
    const {container} = render(
        <Dropzone {...props}>
            {({getInputProps, getRootProps}) => (
                <div {...getRootProps({className: 'root'})}>
                    <span>child</span>
                    <input data-testid="input" {...getInputProps()} />
                </div>
            )}
        </Dropzone>
    );

    return {input: screen.getByTestId<HTMLInputElement>('input'), root: container.firstElementChild as HTMLElement};
}

// the files are read asynchronously
const flushPromises = () => act(() => Promise.resolve());

const transfer = (...files: Array<File>) => ({dataTransfer: {files, types: ['Files']}});
const fileEntry = (file: File) => ({
    file: (resolve: (file: File) => void) => resolve(file),
    isDirectory: false,
});

test('Render the attributes of the root and the input', () => {
    const {root} = renderDropzone({accept: {'image/*': ['.png'], 'invalid': []}, multiple: false});

    expect(root).toMatchSnapshot();
});

test('Render a disabled dropzone', async() => {
    const dropSpy = jest.fn();
    const {input, root} = renderDropzone({disabled: true, onDrop: dropSpy});
    const clickSpy = jest.spyOn(input, 'click');

    expect(root).not.toHaveAttribute('tabindex');
    await userEvent.click(root);
    fireEvent.drop(root, transfer(png));
    await flushPromises();

    expect(clickSpy).not.toHaveBeenCalled();
    expect(dropSpy).not.toHaveBeenCalled();
});

test('Open the file dialog with a click, the keyboard and the reference', async() => {
    const ref = createRef<InstanceType<typeof Dropzone>>();
    const {input, root} = renderDropzone({ref});
    const clickSpy = jest.spyOn(input, 'click');

    await userEvent.click(root);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    act(() => root.focus());
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(clickSpy).toHaveBeenCalledTimes(3);

    await userEvent.keyboard('a');
    // eslint-disable-next-line testing-library/prefer-user-event -- the child can not be focused
    fireEvent.keyDown(screen.getByText('child'), {key: 'Enter'});
    expect(clickSpy).toHaveBeenCalledTimes(3);

    ref.current?.open();
    expect(clickSpy).toHaveBeenCalledTimes(4);
});

test('Do not react to the user if noClick, noDrag and noKeyboard are set', async() => {
    const dropSpy = jest.fn();
    const {input, root} = renderDropzone({noClick: true, noDrag: true, noKeyboard: true, onDrop: dropSpy});
    const clickSpy = jest.spyOn(input, 'click');

    expect(root).not.toHaveAttribute('tabindex');
    await userEvent.click(root);
    // eslint-disable-next-line testing-library/prefer-user-event -- the root can not be focused
    fireEvent.keyDown(root, {key: 'Enter'});
    fireEvent.drop(root, transfer(png));
    await flushPromises();

    expect(clickSpy).not.toHaveBeenCalled();
    expect(dropSpy).not.toHaveBeenCalled();
});

test('Call the callbacks with accepted and rejected files', async() => {
    const dropSpy = jest.fn();
    const acceptedSpy = jest.fn();
    const rejectedSpy = jest.fn();
    const {root} = renderDropzone({
        accept: {'image/*': []},
        onDrop: dropSpy,
        onDropAccepted: acceptedSpy,
        onDropRejected: rejectedSpy,
    });

    fireEvent.drop(root, transfer(png, json, new File([''], '.DS_Store')));
    await waitFor(() => expect(dropSpy).toHaveBeenCalledTimes(1));

    const rejections = [
        {errors: [{code: 'file-invalid-type', message: 'File type must be image/*'}], file: json},
    ];
    expect(dropSpy).toHaveBeenCalledWith([png], rejections, expect.anything());
    expect(acceptedSpy).toHaveBeenCalledWith([png], expect.anything());
    expect(rejectedSpy).toHaveBeenCalledWith(rejections, expect.anything());
});

test('Accept files by their extension if the browser does not know the type', async() => {
    const dropSpy = jest.fn();
    const {root} = renderDropzone({accept: {'image/heic': [], 'text/plain': ['.LOG']}, onDrop: dropSpy});
    const heic = new File(['image'], 'photo.HEIC');
    const log = new File(['log'], 'debug.log');

    fireEvent.drop(root, transfer(heic, log, new File([''], 'file.constructor')));
    await waitFor(() => expect(dropSpy).toHaveBeenCalledTimes(1));

    expect(dropSpy.mock.calls[0][0]).toEqual([heic, log]);
    expect(dropSpy.mock.calls[0][1]).toHaveLength(1);
});

test.each([
    [{maxSize: 1}, 'file-too-large', 'File is larger than 1 byte'],
    [{minSize: 100}, 'file-too-small', 'File is smaller than 100 bytes'],
])('Reject files with the limits %j', async(props, code, message) => {
    const rejectedSpy = jest.fn();
    const acceptedSpy = jest.fn();
    const {root} = renderDropzone({...props, onDropAccepted: acceptedSpy, onDropRejected: rejectedSpy});

    fireEvent.drop(root, transfer(png));
    await waitFor(() => expect(rejectedSpy).toHaveBeenCalledTimes(1));

    expect(rejectedSpy).toHaveBeenCalledWith([{errors: [{code, message}], file: png}], expect.anything());
    expect(acceptedSpy).not.toHaveBeenCalled();
});

test.each([
    [{multiple: false}],
    [{maxFiles: 1}],
])('Reject all files if there are too many with %j', async(props) => {
    const dropSpy = jest.fn();
    const {root} = renderDropzone({...props, onDrop: dropSpy});
    const errors = [{code: 'too-many-files', message: 'Too many files'}];

    fireEvent.drop(root, transfer(png, json));
    await waitFor(() => expect(dropSpy).toHaveBeenCalledTimes(1));

    expect(dropSpy).toHaveBeenCalledWith([], [{errors, file: png}, {errors, file: json}], expect.anything());
});

test('Read the files of dropped folders', async() => {
    const dropSpy = jest.fn();
    const {root} = renderDropzone({onDrop: dropSpy});
    const createFolder = (...batches: Array<Array<object>>) => ({
        createReader: () => ({
            readEntries: (resolve: (entries: Array<object>) => void) => resolve(batches.shift() || []),
        }),
        isDirectory: true,
    });

    fireEvent.drop(root, {
        dataTransfer: {
            items: [
                {kind: 'string'},
                {getAsFile: () => png, kind: 'file'},
                {
                    kind: 'file',
                    webkitGetAsEntry: () => createFolder([fileEntry(json)], [createFolder([fileEntry(png)])]),
                },
            ],
            types: ['Files'],
        },
    });
    await waitFor(() => expect(dropSpy).toHaveBeenCalledTimes(1));

    expect(dropSpy).toHaveBeenCalledWith([png, json, png], [], expect.anything());
});

test('Call onDragEnter for files and onDragLeave after all children have been left', async() => {
    const enterSpy = jest.fn();
    const leaveSpy = jest.fn();
    const {root} = renderDropzone({onDragEnter: enterSpy, onDragLeave: leaveSpy});
    const child = screen.getByText('child');

    fireEvent.dragEnter(root, {dataTransfer: {types: ['text/plain']}});
    fireEvent.dragLeave(root, {dataTransfer: {types: ['text/plain']}});
    await flushPromises();
    expect(enterSpy).not.toHaveBeenCalled();
    expect(leaveSpy).not.toHaveBeenCalled();

    fireEvent.dragEnter(root, transfer(png));
    fireEvent.dragEnter(child, transfer(png));
    fireEvent.dragLeave(root, transfer(png));
    await flushPromises();
    expect(enterSpy).toHaveBeenCalledTimes(2);
    expect(leaveSpy).not.toHaveBeenCalled();

    fireEvent.dragLeave(child, transfer(png));
    expect(leaveSpy).toHaveBeenCalledTimes(1);
});

test('Prevent the browser from opening files which are dropped next to the dropzone', () => {
    renderDropzone();

    const drop = createEvent.drop(document.body, transfer(png));
    fireEvent(document.body, drop);

    expect(drop.defaultPrevented).toBe(true);
});
