import React from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import {type SnackbarType} from '../../components/Snackbar';
import ProgressBar from '../../components/ProgressBar';
import ResourceRequester from '../../services/ResourceRequester';
import RequestPromise from '../../services/Requester/RequestPromise';
import {translate} from '../../utils';
import {ERROR_CODE_REFERENCING_RESOURCES_FOUND} from '../../constants';
import ReferencingResources from '../DeleteReferencedResourceDialog/ReferencingResources';
import styles from './deleteDependantResourcesDialogStyles.scss';
import type {
    Resource,
    DependantResourcesData,
    DependantResourceBatches,
    ReferencingResourcesData,
} from '../../types';

type Props = {
    dependantResourcesData: DependantResourcesData,
    onCancel?: () => void,
    onError?: (error?: any) => void,
    onFinish?: () => void,
    requestOptions?: {[key: string]: any} | null,
};

type ReferencedResource = {
    error: ReferencingResourcesData,
    resource: Resource,
};

interface DeleteDependantResourcesDialogSelf {
    inProgress: boolean,
    finished: boolean,
    showSnackbar: boolean,
    error: string | undefined,
    closed: boolean,
    totalDeletedResources: number,
    referencingResourcesData: Array<ReferencingResourcesData> | null | undefined,
    promises: Array<RequestPromise<any>>,
    resolveReferencingResources: ((confirmed: boolean) => void) | null | undefined,
    readonly title: string,
    readonly detail: string,
    readonly dependantResourceBatches: DependantResourceBatches,
    readonly dependantResourcesCount: number,
    readonly errored: boolean,
    readonly awaitsReferencingResourcesConfirmation: boolean,
    handleConfirm: () => void,
    deleteResources: (resources: Array<Resource>, options?: Record<string, any>) => Promise<void>,
    deleteReferencedResources: (
        referencedResources: Array<Resource>,
        referencingResourcesData: Array<ReferencingResourcesData>
    ) => Promise<void>,
    confirmReferencingResources: (referencingResourcesData: Array<ReferencingResourcesData>) => Promise<boolean>,
    deleteResourceBatches: (batchedResources: DependantResourceBatches) => Promise<void>,
    handleCancel: () => void,
    handleSnackbarCloseClick: () => void,
    readonly snackbarType: SnackbarType | undefined,
    readonly snackbarMessage: string | undefined,
}

const DeleteDependantResourcesDialog = extendable(function DeleteDependantResourcesDialog(
    props: Props,
    self: DeleteDependantResourcesDialogSelf
) {
    return (
        <Dialog
            cancelText={
                self.errored || self.finished
                    ? translate('sulu_admin.close')
                    : translate('sulu_admin.cancel')
            }
            confirmDisabled={self.errored || self.finished}
            confirmLoading={self.inProgress && !self.awaitsReferencingResourcesConfirmation}
            confirmText={translate('sulu_admin.delete')}
            onCancel={self.handleCancel}
            onConfirm={self.handleConfirm}
            onSnackbarCloseClick={self.handleSnackbarCloseClick}
            open={!self.closed}
            snackbarMessage={self.snackbarMessage}
            snackbarType={self.snackbarType}
            title={self.awaitsReferencingResourcesConfirmation
                ? translate('sulu_admin.delete_linked_warning_title')
                : self.title
            }
        >
            {!self.inProgress && !self.finished && !self.errored && (
                <p>
                    {self.detail}
                </p>
            )}

            {self.referencingResourcesData && (
                <ReferencingResources
                    allowDeletion={true}
                    referencingResourcesData={self.referencingResourcesData}
                />
            )}

            {(self.inProgress || self.finished || self.errored) && !self.awaitsReferencingResourcesConfirmation && (
                <React.Fragment>
                    <div className={styles.progressBar}>
                        <ProgressBar
                            max={self.dependantResourcesCount}
                            skin={self.errored
                                ? 'error'
                                : self.finished
                                    ? 'success'
                                    : 'progress'}
                            value={self.errored
                                ? self.totalDeletedResources + 1
                                : self.totalDeletedResources
                            }
                        />
                    </div>

                    <p>
                        {translate('sulu_admin.delete_dependants_progress_text', {
                            count: `${self.totalDeletedResources}/${self.dependantResourcesCount}`,
                        })}
                    </p>
                </React.Fragment>
            )}
        </Dialog>
    );
}, {
    setup(self) {
        self.promises = [];

        self.resolveReferencingResources = undefined;

        self.handleConfirm = action(() => {
            const {onFinish, onError} = self.props;

            if (self.resolveReferencingResources) {
                self.resolveReferencingResources(true);

                return;
            }

            self.inProgress = true;

            self.deleteResourceBatches(self.dependantResourceBatches)
                .then(action(() => {
                    if (!self.inProgress) {
                        // cancelled
                        return;
                    }

                    self.inProgress = false;
                    self.finished = true;

                    if (!onFinish) {
                        return;
                    }

                    onFinish();
                }))
                .catch((errorResponse) => {
                    errorResponse.json().then(action((error) => {
                        self.inProgress = false;
                        self.error = error.detail
                            || error.title
                            || translate('sulu_admin.unexpected_delete_server_error');

                        if (!onError) {
                            return;
                        }

                        onError(error);
                    }));
                });
        });

        self.deleteResources = (resources: Array<Resource>, options: Record<string, any> = {}): Promise<void> => {
            const {requestOptions} = self.props;
            const handledPromises: Array<Promise<ReferencedResource | undefined>> = [];

            resources.forEach((resource: Resource) => {
                const promise = ResourceRequester.delete(resource.resourceKey, {
                    ...requestOptions,
                    ...options,
                    id: resource.id,
                });

                promise
                    .then(action(() => {
                        self.totalDeletedResources++;
                    }))
                    .catch(() => {
                        // Ignore exception here, because it is being caught in `handleConfirm`
                        // This just prevents an `Uncaught (in promise)` exception to be thrown
                    });

                self.promises.push(promise);
                handledPromises.push(promise.then(() => undefined, (errorResponse) => {
                    if (errorResponse.status !== 409) {
                        return Promise.reject(errorResponse);
                    }

                    return errorResponse.clone().json().then((error) => {
                        if (error.code !== ERROR_CODE_REFERENCING_RESOURCES_FOUND) {
                            return Promise.reject(errorResponse);
                        }

                        return {resource, error};
                    });
                }));
            });

            return Promise.all(handledPromises)
                .then((results) => {
                    self.promises.splice(0, self.promises.length);

                    const referenced = results.filter((result) => !!result);

                    return self.deleteReferencedResources(
                        referenced.map(({resource}) => resource),
                        referenced.map(({error}) => error)
                    );
                });
        };

        self.deleteReferencedResources = (
            referencedResources: Array<Resource>,
            referencingResourcesData: Array<ReferencingResourcesData>
        ): Promise<void> => {
            if (referencedResources.length === 0 || !self.inProgress) {
                return Promise.resolve();
            }

            return self.confirmReferencingResources(referencingResourcesData)
                .then((confirmed) => {
                    if (!confirmed) {
                        return;
                    }

                    return self.deleteResources(referencedResources, {force: true});
                });
        };

        self.confirmReferencingResources = action((
            referencingResourcesData: Array<ReferencingResourcesData>
        ): Promise<boolean> => {
            self.referencingResourcesData = referencingResourcesData;

            return new Promise((resolve) => {
                self.resolveReferencingResources = action((confirmed: boolean) => {
                    self.referencingResourcesData = undefined;
                    self.resolveReferencingResources = undefined;

                    resolve(confirmed);
                });
            });
        });

        self.deleteResourceBatches = (batchedResources: DependantResourceBatches): Promise<void> => {
            if (batchedResources.length === 0) {
                return Promise.resolve();
            }

            const [currentBatch, ...remainingBatches] = batchedResources;

            return self.deleteResources(currentBatch)
                .then(() => {
                    if (!self.inProgress) {
                        // do not delete next batch if user cancelled the dialog during the previous batch
                        return;
                    }

                    return self.deleteResourceBatches(remainingBatches);
                });
        };

        self.handleCancel = action(() => {
            const {onCancel} = self.props;

            if (self.inProgress) {
                self.inProgress = false;

                if (self.resolveReferencingResources) {
                    self.resolveReferencingResources(false);
                }

                self.promises.forEach((promise: RequestPromise<any>) => {
                    promise.abort();
                });
            }

            self.closed = true;

            if (!onCancel) {
                return;
            }

            onCancel();
        });

        self.handleSnackbarCloseClick = action(() => {
            self.showSnackbar = false;
        });
    },
    methods: {
        inProgress: false,

        finished: false,

        showSnackbar: true,

        error: undefined,

        closed: false,

        totalDeletedResources: 0,

        referencingResourcesData: undefined,

        componentDidUpdate(prevProps: Props) {
            if (!equals(toJS(prevProps.dependantResourcesData), toJS(this.props.dependantResourcesData))
                || !equals(toJS(prevProps.requestOptions), toJS(this.props.requestOptions))) {
                this.inProgress = false;
                this.finished = false;
                this.showSnackbar = true;
                this.error = undefined;
                this.closed = false;
                this.totalDeletedResources = 0;
                this.referencingResourcesData = undefined;
                this.promises = [];
                this.resolveReferencingResources = undefined;
            }
        },

        get title(): string {
            return this.props.dependantResourcesData.title;
        },

        get detail(): string {
            return this.props.dependantResourcesData.detail;
        },

        get dependantResourceBatches(): DependantResourceBatches {
            return this.props.dependantResourcesData.dependantResourceBatches;
        },

        get dependantResourcesCount(): number {
            return this.props.dependantResourcesData.dependantResourcesCount;
        },

        get errored(): boolean {
            return !!this.error;
        },

        get awaitsReferencingResourcesConfirmation(): boolean {
            return !!this.referencingResourcesData;
        },

        get snackbarType(): SnackbarType | undefined {
            if (this.showSnackbar && this.errored) {
                return 'error';
            }

            return undefined;
        },

        get snackbarMessage(): string | undefined {
            if (this.snackbarType === 'error' && this.error) {
                return this.error;
            }

            return undefined;
        },
    },
});

decorate(DeleteDependantResourcesDialog, {
    inProgress: observable,
    finished: observable,
    showSnackbar: observable,
    error: observable,
    closed: observable,
    totalDeletedResources: observable,
    referencingResourcesData: observable.ref,
    title: computed,
    detail: computed,
    dependantResourceBatches: computed,
    dependantResourcesCount: computed,
    errored: computed,
    awaitsReferencingResourcesConfirmation: computed,
    snackbarType: computed,
    snackbarMessage: computed,
});

export default DeleteDependantResourcesDialog;
