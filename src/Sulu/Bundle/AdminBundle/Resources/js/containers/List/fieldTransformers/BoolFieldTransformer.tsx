import React from 'react';
import Checkbox from '../../../components/Checkbox';
import type {ReactNode} from 'react';
import type {FieldTransformer} from '../types';

export default class BoolFieldTransformer implements FieldTransformer {
    transform(value?: any): ReactNode {
        return <Checkbox checked={!!value} disabled={true} />;
    }
}
