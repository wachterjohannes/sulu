/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
import React, {useLayoutEffect, useRef, useState} from 'react';
import useDrag from './useDrag';
import type {CSSProperties, KeyboardEvent, MouseEvent as ReactMouseEvent} from 'react';

type Props = {
    draggable?: boolean,
    label: string,
    onChange: (value: number | string) => void,
    value: number | string,
};

const MAXIMUM = 255;

const inputStyle: CSSProperties = {
    width: '80%',
    padding: '4px 10% 3px',
    border: 'none',
    boxShadow: 'inset 0 0 0 1px #ccc',
    fontSize: '11px',
};

const labelStyle: CSSProperties = {
    display: 'block',
    textAlign: 'center',
    fontSize: '11px',
    color: '#222',
    paddingTop: '3px',
    paddingBottom: '4px',
    textTransform: 'capitalize',
};

let idCounter = 1;

/** Input whose value can be changed with the arrow keys and by dragging its label as well. */
export default function EditableInput({draggable, label, onChange, value}: Props) {
    const text = String(value).toUpperCase();
    const [id] = useState(() => 'rc-editable-input-' + idCounter++);
    // the value while the input is focused, the valid one replaces it afterwards
    const [state, setState] = useState<{blurValue: string | null, value: number | string}>({
        blurValue: text,
        value: text,
    });
    const inputRef = useRef<HTMLInputElement>(null);
    const previousRef = useRef({stateValue: state.value, value});

    // eslint-disable-next-line react-hooks/exhaustive-deps -- compares with the previous rendering
    useLayoutEffect(() => {
        const {current: previous} = previousRef;
        previousRef.current = {stateValue: state.value, value};

        if (value === state.value || (previous.value === value && previous.stateValue === state.value)) {
            return;
        }

        setState(inputRef.current === document.activeElement
            ? {blurValue: text, value: state.value}
            : {blurValue: state.blurValue ? null : text, value: text}
        );
    });

    const setValue = (value: number | string) => {
        onChange(value);
        setState((state) => ({...state, value}));
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        const number = Number(event.currentTarget.value.replace(/%/g, ''));
        const offset = {ArrowDown: -1, ArrowUp: 1}[event.key];

        if (offset && !isNaN(number)) {
            setValue(number + offset);
        }
    };

    const handleLabelMouseDown = useDrag((event: MouseEvent | ReactMouseEvent) => {
        const newValue = Math.round(Number(value) + event.movementX);
        if (newValue >= 0 && newValue <= MAXIMUM) {
            onChange(newValue);
        }
    });

    return (
        <div style={{position: 'relative'}}>
            <input
                id={id}
                onBlur={() => setState((state) => state.blurValue
                    ? {blurValue: null, value: state.blurValue}
                    : state
                )}
                onChange={(event) => setValue(event.currentTarget.value)}
                onKeyDown={handleKeyDown}
                ref={inputRef}
                spellCheck={false}
                style={inputStyle}
                value={state.value}
            />
            <label
                htmlFor={id}
                onMouseDown={draggable
                    ? (event) => {
                        event.preventDefault();
                        handleLabelMouseDown(event);
                    }
                    : undefined
                }
                style={draggable ? {...labelStyle, cursor: 'ew-resize'} : labelStyle}
            >
                {label}
            </label>
        </div>
    );
}
