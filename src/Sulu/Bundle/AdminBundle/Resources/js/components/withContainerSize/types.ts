import type {ReactElement} from 'react';

export type WithContainerSizeElement = ReactElement<any> & {containerDidMount?: () => {}};
