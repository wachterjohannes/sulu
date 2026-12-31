import React from 'react';
import log from 'loglevel';
import {action, computed, observable} from 'mobx';
import symfonyRouting from 'fos-jsrouting/router';
import {
    assertOptionType,
    getOption,
    getRequiredOption,
    replaceDeprecatedOption,
} from '../../../services/optionValidator';
import Dropzone from '../../../components/Dropzone';
import {translate, transformBytesToReadableString} from '../../../utils';
import ResourceStore from '../../../stores/ResourceStore';
import Router from '../../../services/Router';
import ListStore from '../../../containers/List/stores/ListStore';
import {Requester} from '../../../services';
import AbstractListToolbarAction from './AbstractListToolbarAction';
import type {ListView} from '../List';
import type {ToolbarItemConfig} from '../../../containers/Toolbar/types';

type DropzoneRef = {open: () => void};

const defaultOptions: RequestInit = {
    credentials: 'same-origin',
    headers: {
        'X-Requested-With': 'XMLHttpRequest',
    },
};

export default class UploadToolbarAction extends AbstractListToolbarAction {
    @observable dropzoneRef: DropzoneRef | null | undefined;
    @observable errors: string[] = [];

    constructor(
        listStore: ListStore,
        list: ListView,
        router: Router,
        locales: Array<string> | undefined,
        resourceStore: ResourceStore | undefined,
        options: {[key: string]: unknown}
    ) {
        replaceDeprecatedOption(options, 'routeName', 'route_name');
        replaceDeprecatedOption(options, 'minSize', 'min_size');
        replaceDeprecatedOption(options, 'maxSize', 'max_size');
        replaceDeprecatedOption(options, 'requestPropertyName', 'request_property_name');
        replaceDeprecatedOption(options, 'requestParameters', 'request_parameters');
        replaceDeprecatedOption(options, 'routerAttributesToRequest', 'router_attributes_to_request');

        if (options.errorCodeMapping) {
            // @deprecated
            log.warn(
                'The "errorCodeMapping" option is deprecated and will be removed. ' +
                'The API should return a specific error message in the "detail" property of the response instead.'
            );
        }

        super(listStore, list, router, locales, resourceStore, options);
    }

    @action setDropzoneRef = (ref?: DropzoneRef | null | undefined) => {
        this.dropzoneRef = ref;
    };

    @action handleClick = () => {
        const {dropzoneRef} = this;

        if (dropzoneRef) {
            dropzoneRef.open();
            this.removeErrors();
        }
    };

    removeErrors = () => {
        for (const error of this.errors) {
            this.removeError(error);
        }
    };

    @action removeError = (errorToRemove: string) => {
        this.errors = this.errors.filter((existingError) => errorToRemove !== existingError);
        this.list.errors = this.list.errors.filter((existingError) => errorToRemove !== existingError);
    };

    @action addError = (error: string) => {
        this.removeError(error);

        this.errors = [...this.errors, error];
        this.list.errors = [...this.list.errors, error];
    };

    handleError = (fileRejections: any[]) => {
        for (const {errors, file} of fileRejections) {
            for (const {code} of errors) {
                const {accept, maxFiles, maxSize, minSize} = this;
                const isKnown = [
                    'file-invalid-type',
                    'file-too-large',
                    'file-too-small',
                    'too-many-files',
                ].includes(code);

                this.addError(translate(
                    isKnown ? 'sulu_admin.dropzone_error_' + code : 'sulu_admin.unexpected_upload_error',
                    {
                        allowedTypes: accept ? Object.keys(accept).join(', ') : undefined,
                        fileName: file.name,
                        fileType: file.type,
                        maxFiles,
                        maxSize: maxSize ? transformBytesToReadableString(maxSize) : undefined,
                        minSize: minSize ? transformBytesToReadableString(minSize) : undefined,
                    }
                ));
            }
        }
    };

    @action handleConfirm = (files: File[]) => {
        const {multiple, requestPropertyName} = this;
        const formData = new FormData();

        for (const file of files) {
            if (!multiple) {
                formData.append(requestPropertyName, file);

                break;
            }

            formData.append(requestPropertyName + '[]', file);
        }

        Requester.fetch(this.url, {...defaultOptions, method: 'POST', body: formData}).then((response) => {
            if (!response.ok) {
                const translatedErrorMessage = translate(
                    this.errorCodeMapping[response.status] || 'sulu_admin.unexpected_upload_error',
                    {statusText: response.statusText}
                );

                response.json().then((error) => {
                    this.addError(error.detail || error.title || translatedErrorMessage);
                }).catch(() => {
                    this.addError(translatedErrorMessage);
                });

                return;
            }

            this.listStore.reload();
        });
    };

    @computed get label(): string {
        return translate(getOption(this.options, 'label', 'string') ?? 'sulu_admin.upload');
    }

    @computed get icon(): string {
        return getOption(this.options, 'icon', 'string') ?? 'su-upload';
    }

    @computed get url(): string {
        return symfonyRouting.generate(
            getRequiredOption(this.options, 'route_name', 'string'),
            this.requestParameters
        );
    }

    @computed get errorCodeMapping(): Readonly<Record<string, any>> {
        const {errorCodeMapping = {}} = this.options;

        if (errorCodeMapping !== null) {
            assertOptionType('errorCodeMapping', errorCodeMapping, 'object');
        }

        return errorCodeMapping as Record<string, any>;
    }

    @computed get requestParameters(): Readonly<Record<string, any>> {
        const attributesToRequest = getOption(this.options, 'request_parameters', 'object');
        const routerAttributesToRequest = getOption(this.options, 'router_attributes_to_request', 'object') ?? {};
        const {attributes: routerAttributes} = this.router;

        const requestParameters = {};
        Object.keys(routerAttributesToRequest)
            .forEach((routerAttributeKey) => {
                const requestAttributeKey = getRequiredOption(
                    routerAttributesToRequest,
                    routerAttributeKey,
                    'string'
                );
                const attributeName = isNaN(Number(routerAttributeKey))
                    ? routerAttributeKey
                    : requestAttributeKey;

                requestParameters[requestAttributeKey] = routerAttributes[attributeName];
            });

        return {...requestParameters, ...attributesToRequest};
    }

    @computed get accept(): {[key: string]: string[]} | undefined {
        const accept = this.options.accept ?? undefined;
        assertOptionType('accept', accept, 'array');

        if (!accept?.length) {
            return undefined;
        }

        const dropzoneObjectOption: {[key: string]: string[]} = {};
        accept.forEach((type) => {
            dropzoneObjectOption[type] = [];
        });

        return dropzoneObjectOption;
    }

    @computed get minSize(): number | undefined {
        const minSize = this.options.min_size ?? undefined;
        assertOptionType('min_size', minSize, 'number');

        return minSize;
    }

    @computed get maxSize(): number | undefined {
        const maxSize = this.options.max_size ?? undefined;
        assertOptionType('max_size', maxSize, 'number');

        return maxSize;
    }

    @computed get multiple(): boolean {
        return getOption(this.options, 'multiple', 'boolean') ?? false;
    }

    @computed get maxFiles(): number | undefined {
        return this.multiple ? undefined : 1;
    }

    @computed get requestPropertyName(): string {
        const requestPropertyName = this.options.request_property_name || (this.multiple ? 'files' : 'file');

        return getRequiredOption({request_property_name: requestPropertyName}, 'request_property_name', 'string');
    }

    getToolbarItemConfig(): ToolbarItemConfig<any> {
        return {
            type: 'button',
            label: this.label,
            icon: this.icon,
            onClick: this.handleClick,
        };
    }

    getNode() {
        return (
            <Dropzone
                accept={this.accept}
                key="sulu_admin.upload"
                maxFiles={this.maxFiles}
                maxSize={this.maxSize}
                minSize={this.minSize}
                multiple={this.multiple}
                noClick={true}
                noDrag={true}
                noKeyboard={true}
                onDropAccepted={this.handleConfirm}
                onDropRejected={this.handleError}
                ref={this.setDropzoneRef}
            >
                {({getRootProps, getInputProps}) => {
                    return (
                        <div {...getRootProps()}>
                            <input {...getInputProps()} />
                        </div>
                    );
                }}
            </Dropzone>
        );
    }
}
