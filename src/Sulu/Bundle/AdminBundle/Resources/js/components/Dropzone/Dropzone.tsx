import React from 'react';
import {extendable} from '../../compat/extendable';
import useDropzone from './useDropzone';
import type {ReactNode} from 'react';
import type {DropzoneProps, DropzoneState} from './types';

type Props = DropzoneProps & {
    children: (state: DropzoneState) => ReactNode,
};

export default extendable(function Dropzone({children, ...props}: Props, self: Pick<DropzoneState, 'open'>) {
    const state = useDropzone(props);
    self.open = state.open;

    return <>{children(state)}</>;
}, {
    usesHooks: true,
});
