export default class RequestPromise<T> extends Promise<T> {
    abortController: AbortController | null | undefined;

    setAbortController(abortController?: AbortController | null | undefined) {
        this.abortController = abortController;
    }

    abort() {
        if (!this.abortController) {
            throw new Error('A request can only be aborted if the setAbortController function was called.');
        }
        this.abortController.abort();
    }

    then(onFulfilled?: ((arg0?: any) => Promise<any> | any) | null | undefined, onRejected?: ((arg0?: any) => Promise<any> | any) | null | undefined): RequestPromise<any> {
        const requestPromise: RequestPromise<any> = ((super.then(onFulfilled, onRejected) as any) as RequestPromise<any>);
        requestPromise.setAbortController(this.abortController);

        return requestPromise;
    }

    catch(onReject?: ((arg0?: any) => Promise<any> | any) | null | undefined): RequestPromise<any> {
        const requestPromise = ((super.catch(onReject) as any) as RequestPromise<any>);
        requestPromise.setAbortController(this.abortController);

        return requestPromise;
    }
}
