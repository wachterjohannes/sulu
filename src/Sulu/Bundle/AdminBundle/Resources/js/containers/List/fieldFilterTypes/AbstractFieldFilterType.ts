import {action, observable} from 'mobx';
import type {ReactNode} from 'react';

export default class AbstractFieldFilterType<T> {
    onChange: (value: T) => void;
    parameters: {[key: string]: unknown} | null | undefined;
    options: Record<string, any>;
    @observable value: T;

    constructor(
        onChange: (value: T) => void,
        parameters: {[key: string]: unknown} | null | undefined,
        value: T,
        options: Record<string, any> = {}
    ) {
        this.onChange = onChange;
        this.parameters = parameters;
        this.value = value;
        this.options = options;
    }

    destroy() {}

    @action setValue(value: T): void {
        this.value = value;
    }

    confirm = (): void => {

    };

    getFormNode(): ReactNode {
        return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    getValueNode(value: T): Promise<ReactNode> {
        return Promise.resolve(null);
    }
}
