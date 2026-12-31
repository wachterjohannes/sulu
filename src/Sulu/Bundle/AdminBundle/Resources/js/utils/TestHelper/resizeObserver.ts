type ResizeObserverMock = {
    getInstances: () => Array<any>,
    reset: () => void,
    trigger: (index?: number, entries?: Array<Record<string, any>>) => void,
};

function mockResizeObserver(): ResizeObserverMock {
    const instances: Array<any> = [];

    (window as any).ResizeObserver = jest.fn(function(this: any, callback: any) {
        this.callback = callback;
        this.disconnect = jest.fn();
        this.observe = jest.fn();
        this.unobserve = jest.fn();
        instances.push(this);
    });

    return {
        getInstances: () => instances,
        reset: () => {
            instances.splice(0, instances.length);
        },
        trigger: (index: number = 0, entries: Array<Record<string, any>> = []) => {
            instances[index].callback(entries);
        },
    };
}

export default mockResizeObserver;
