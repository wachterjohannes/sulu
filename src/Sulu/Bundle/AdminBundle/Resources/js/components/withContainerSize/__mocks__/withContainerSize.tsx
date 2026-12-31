import React, {useLayoutEffect, useRef} from 'react';
import type {ComponentType} from 'react';

export default function withContainerSize(Component: ComponentType<any>) {
    return function WithContainerSizeComponent(props: Record<string, any>) {
        const componentRef = useRef<{containerDidMount?: () => void}>(null);

        useLayoutEffect(() => {
            componentRef.current?.containerDidMount?.();

            if (props.mountSpy) {
                Promise.resolve().then(props.mountSpy);
            }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- has to run once like componentDidMount
        }, []);

        return <Component {...props} containerHeight={360} containerWidth={640} ref={componentRef} />;
    };
}
