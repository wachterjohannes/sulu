import {computed} from 'mobx';
import log from 'loglevel';
import type {IObservableValue} from 'mobx';
import type {FinishFieldHandler, FormStoreInterface, SaveHandler} from './types';

export default class FormInspector {
    formStore: FormStoreInterface;
    saveHandlers: Array<SaveHandler> = [];
    finishFieldHandlers: Array<FinishFieldHandler> = [];
    locales: Array<string> | null | undefined;

    constructor(formStore: FormStoreInterface, locales?: Array<string> | null | undefined) {
        this.formStore = formStore;
        this.locales = locales;
    }

    @computed get resourceKey(): string | null | undefined {
        return this.formStore.resourceKey;
    }

    @computed get locale(): IObservableValue<string> | null | undefined {
        return this.formStore.locale;
    }

    @computed get localeSwitchable(): boolean {
        return !!this.locale && !!this.locales && this.locales.length > 1;
    }

    @computed get options(): Record<string, any> {
        return this.formStore.options;
    }

    @computed get metadataOptions(): Record<string, any> | null | undefined {
        return this.formStore.metadataOptions;
    }

    @computed get errors(): Record<string, any> {
        return this.formStore.errors;
    }

    @computed get id(): string | null | undefined | number {
        return this.formStore.id;
    }

    @computed get locked(): boolean {
        return !!this.formStore.locked;
    }

    getValueByPath(path: string): unknown {
        return this.formStore.getValueByPath(path);
    }

    getValuesByTag(tagName: string): Array<unknown> {
        return this.formStore.getValuesByTag(tagName);
    }

    getPathsByTag(tagName: string): Array<string> {
        return this.formStore.getPathsByTag(tagName);
    }

    getSchemaEntryByPath(schemaPath: string) {
        return this.formStore.getSchemaEntryByPath(schemaPath);
    }

    addSaveHandler(saveHandler: SaveHandler) {
        this.saveHandlers.push(saveHandler);
    }

    triggerSaveHandler(options?: string | null | undefined | {[key: string]: any}) {
        if (typeof options === 'string') {
            log.warn(
                'Passing a string to the "submit" method is deprecated since 2.2 and will be removed. ' +
                'Pass an object with an "action" property instead.'
            );
        }

        this.saveHandlers.forEach((saveHandler) => saveHandler(options));
    }

    addFinishFieldHandler(finishFieldHandler: FinishFieldHandler): () => void {
        this.finishFieldHandlers.push(finishFieldHandler);

        return (): void => {
            this.finishFieldHandlers = this.finishFieldHandlers.filter((handler) => handler !== finishFieldHandler);
        };
    }

    finishField(dataPath: string, schemaPath: string) {
        this.formStore.finishField(dataPath);
        this.finishFieldHandlers.forEach((finishFieldHandler) => finishFieldHandler(dataPath, schemaPath));
    }

    isFieldModified(dataPath: string): boolean {
        return this.formStore.isFieldModified(dataPath);
    }
}
