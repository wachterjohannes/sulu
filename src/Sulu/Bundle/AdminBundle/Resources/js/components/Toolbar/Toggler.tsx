import React from 'react';
import {extendable} from '../../compat/extendable';
import TogglerComponent from '../Toggler';
import Button from './Button';
import type {Toggler as TogglerProps} from './types';

export default extendable(function Toggler({disabled, label, loading, onClick, skin, value}: TogglerProps) {
    return (
        <Button disabled={disabled} loading={loading} onClick={onClick} skin={skin}>
            <TogglerComponent checked={value} onChange={onClick}>
                {label}
            </TogglerComponent>
        </Button>
    );
}, {
    alwaysRenders: true,
});
