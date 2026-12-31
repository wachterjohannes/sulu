/* eslint-disable react/jsx-no-bind -- the few elements always render together, stable handlers save nothing */
/* eslint-disable jsx-a11y/no-static-element-interactions */
import React, {useEffect, useReducer, useRef} from 'react';
import {getColorState, hslToRgb, hsvToRgb, isValidHex, parseColor} from './color';
import EditableInput from './EditableInput';
import useDrag from './useDrag';
import type {CSSProperties, MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent} from 'react';
import type {ColorState, Rgb} from './color';

type PointerEvent = MouseEvent | ReactMouseEvent | ReactTouchEvent;

type Props = {
    color?: string,
    onChangeComplete: (color: ColorState) => void,
};

const CHANGE_DELAY = 100;
const SATURATION_INTERVAL = 50;
const DEFAULT_COLOR = {a: 1, h: 250, l: 0.2, s: 0.5};

const fillStyle: CSSProperties = {position: 'absolute', top: '0px', right: '0px', bottom: '0px', left: '0px'};
const flexStyle: CSSProperties = {flex: '1', paddingLeft: '6px'};

const saturationPointerStyle: CSSProperties = {
    width: '4px',
    height: '4px',
    boxShadow: '0 0 0 1.5px #fff, inset 0 0 1px 1px rgba(0,0,0,.3),\n            0 0 1px 2px rgba(0,0,0,.4)',
    borderRadius: '50%',
    cursor: 'hand',
    WebkitTransform: 'translate(-2px, -2px)',
    transform: 'translate(-2px, -2px)',
};

const sliderStyle: CSSProperties = {
    width: '4px',
    borderRadius: '1px',
    height: '8px',
    boxShadow: '0 0 2px rgba(0, 0, 0, .6)',
    background: '#fff',
};

const sliderTransformStyle: CSSProperties = {
    WebkitTransform: 'translateX(-2px)',
    transform: 'translateX(-2px)',
};

const SATURATION_CSS = `
          .saturation-white {
            background: -webkit-linear-gradient(to right, #fff, rgba(255,255,255,0));
            background: linear-gradient(to right, #fff, rgba(255,255,255,0));
          }
          .saturation-black {
            background: -webkit-linear-gradient(to top, #000, rgba(0,0,0,0));
            background: linear-gradient(to top, #000, rgba(0,0,0,0));
          }
        `;

const HUE_CSS = `
            .hue-horizontal {
              background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0
                33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);
              background: -webkit-linear-gradient(to right, #f00 0%, #ff0
                17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);
            }

            .hue-vertical {
              background: linear-gradient(to top, #f00 0%, #ff0 17%, #0f0 33%,
                #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);
              background: -webkit-linear-gradient(to top, #f00 0%, #ff0 17%,
                #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);
            }
          `;

let checkerboard: string | undefined;

/** Pattern behind transparent colors. */
const getCheckerboard = (): string => {
    if (checkerboard === undefined) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 16;
        const context = canvas.getContext('2d');
        if (context) {
            context.fillStyle = 'rgba(0,0,0,.08)';
            context.fillRect(0, 0, 8, 8);
            context.fillRect(8, 8, 8, 8);
        }
        checkerboard = context ? `url(${canvas.toDataURL()}) center left` : '';
    }

    return checkerboard;
};

const getPosition = (event: PointerEvent, element: HTMLElement) => {
    const {pageX, pageY} = 'touches' in event ? event.touches[0] : event;
    const {height, left, top, width} = element.getBoundingClientRect();

    return {height, width, x: pageX - left - window.scrollX, y: pageY - top - window.scrollY};
};

const limit = (value: number, max: number) => Math.min(max, Math.max(0, value));

/** Renders the same elements as the "SketchPicker" of react-color without transparency. */
export default function SketchPicker({color, onChangeComplete}: Props) {
    const [, rerender] = useReducer((count: number) => count + 1, 0);
    const oldHueRef = useRef(0);
    const state = color
        ? getColorState(parseColor(color), oldHueRef.current)
        : getColorState(hslToRgb(DEFAULT_COLOR), oldHueRef.current, DEFAULT_COLOR.h);
    oldHueRef.current = state.oldHue;
    const {hex, hsl, hsv, rgb} = state;

    const saturationRef = useRef<HTMLDivElement>(null);
    const hueRef = useRef<HTMLDivElement>(null);
    const changeTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const saturationTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const saturationChangeRef = useRef<() => void>(undefined);

    useEffect(() => () => clearTimeout(saturationTimeoutRef.current), []);

    const change = (color: Rgb | undefined, source: string, newHue?: number) => {
        const state = getColorState(color, newHue || oldHueRef.current, newHue, source);
        oldHueRef.current = state.oldHue;
        rerender();

        clearTimeout(changeTimeoutRef.current);
        changeTimeoutRef.current = setTimeout(() => onChangeComplete(state), CHANGE_DELAY);
    };

    const runSaturationChange = () => {
        saturationTimeoutRef.current = undefined;
        const change = saturationChangeRef.current;
        if (change) {
            saturationChangeRef.current = undefined;
            change();
            saturationTimeoutRef.current = setTimeout(runSaturationChange, SATURATION_INTERVAL);
        }
    };

    const handleSaturationChange = (event: PointerEvent) => {
        const {height, width, x, y} = getPosition(event, saturationRef.current!);
        const newHsv = {
            a: hsl.a,
            h: hsl.h,
            s: limit(x, width) / width,
            v: 1 - limit(y, height) / height,
        };

        saturationChangeRef.current = () => change(hsvToRgb(newHsv), 'hsv', newHsv.h);
        if (!saturationTimeoutRef.current) {
            runSaturationChange();
        }
    };

    const handleHueChange = (event: PointerEvent) => {
        const {clientWidth} = hueRef.current!;
        const {x} = getPosition(event, hueRef.current!);
        const h = x > clientWidth ? 359 : 360 * (Math.max(0, x) * 100 / clientWidth) / 100;

        if (hsl.h !== h) {
            change(hslToRgb({...hsl, h}), 'hsl', h);
        }
    };

    const handleSaturationMouseDown = useDrag(handleSaturationChange);
    const handleHueMouseDown = useDrag(handleHueChange);

    const handleHexChange = (value: number | string) => {
        // the arrow keys only change the text
        if (typeof value === 'string' && value && isValidHex(value)) {
            change(parseColor(value), 'hex');
        }
    };

    const handleRgbChange = (channel: 'b' | 'g' | 'r', value: number | string) => {
        if (value && !isNaN(Number(value))) {
            change({...rgb, [channel]: parseFloat(String(value))}, 'rgb');
        }
    };

    const {r, g, b, a} = rgb;

    return (
        <div
            className="sketch-picker "
            style={{
                width: 200,
                padding: '10px 10px 0',
                boxSizing: 'initial',
                background: '#fff',
                borderRadius: '4px',
                boxShadow: '0 0 0 1px rgba(0,0,0,.15), 0 8px 16px rgba(0,0,0,.15)',
            }}
        >
            <div style={{width: '100%', paddingBottom: '75%', position: 'relative', overflow: 'hidden'}}>
                <div
                    onMouseDown={handleSaturationMouseDown}
                    onTouchMove={handleSaturationChange}
                    onTouchStart={handleSaturationChange}
                    ref={saturationRef}
                    style={{...fillStyle, background: `hsl(${hsl.h},100%, 50%)`}}
                >
                    <style>{SATURATION_CSS}</style>
                    <div className="saturation-white" style={fillStyle}>
                        <div className="saturation-black" style={fillStyle} />
                        <div
                            style={{
                                position: 'absolute',
                                top: -(hsv.v * 100) + 100 + '%',
                                left: hsv.s * 100 + '%',
                                cursor: 'default',
                            }}
                        >
                            <div style={saturationPointerStyle} />
                        </div>
                    </div>
                </div>
            </div>
            <div className="flexbox-fix" style={{display: 'flex'}}>
                <div style={{padding: '4px 0', flex: '1'}}>
                    <div style={{position: 'relative', height: '10px', overflow: 'hidden'}}>
                        <div style={fillStyle}>
                            <div
                                className="hue-horizontal"
                                onMouseDown={handleHueMouseDown}
                                onTouchMove={handleHueChange}
                                onTouchStart={handleHueChange}
                                ref={hueRef}
                                style={{padding: '0 2px', position: 'relative', height: '100%'}}
                            >
                                <style>{HUE_CSS}</style>
                                <div style={{position: 'absolute', left: hsl.h * 100 / 360 + '%'}}>
                                    <div style={{marginTop: '1px', ...sliderStyle, ...sliderTransformStyle}} />
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* transparency is not supported, but the elements exist in the markup */}
                    <div
                        style={{
                            position: 'relative',
                            height: '10px',
                            marginTop: '4px',
                            overflow: 'hidden',
                            display: 'none',
                        }}
                    >
                        <div style={fillStyle}>
                            <div style={{...fillStyle, overflow: 'hidden'}}>
                                <div style={fillStyle} />
                            </div>
                            <div
                                style={{
                                    ...fillStyle,
                                    background: `linear-gradient(to right, rgba(${r},${g},${b}, 0) 0%, `
                                        + `rgba(${r},${g},${b}, 1) 100%)`,
                                }}
                            />
                            <div style={{position: 'relative', height: '100%', margin: '0 3px'}}>
                                <div style={{position: 'absolute', left: a * 100 + '%'}}>
                                    <div style={{...sliderStyle, marginTop: '1px', ...sliderTransformStyle}} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div
                    style={{
                        width: '24px',
                        height: '10px',
                        position: 'relative',
                        marginTop: '4px',
                        marginLeft: '4px',
                        borderRadius: '3px',
                    }}
                >
                    <div style={{...fillStyle, background: getCheckerboard()}} />
                    <div
                        style={{
                            ...fillStyle,
                            borderRadius: '2px',
                            background: `rgba(${r},${g},${b},${a})`,
                            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.15), inset 0 0 4px rgba(0,0,0,.25)',
                        }}
                    />
                </div>
            </div>
            <div className="flexbox-fix" style={{display: 'flex', paddingTop: '4px'}}>
                <div style={{flex: '2'}}>
                    <EditableInput label="hex" onChange={handleHexChange} value={hex.replace('#', '')} />
                </div>
                <div style={flexStyle}>
                    <EditableInput draggable={true} label="r" onChange={(r) => handleRgbChange('r', r)} value={r} />
                </div>
                <div style={flexStyle}>
                    <EditableInput draggable={true} label="g" onChange={(g) => handleRgbChange('g', g)} value={g} />
                </div>
                <div style={flexStyle}>
                    <EditableInput draggable={true} label="b" onChange={(b) => handleRgbChange('b', b)} value={b} />
                </div>
                <div style={{...flexStyle, display: 'none'}}>
                    <EditableInput draggable={true} label="a" onChange={() => {}} value={Math.round(a * 100)} />
                </div>
            </div>
            <div
                className="flexbox-fix"
                style={{
                    margin: '0 -10px',
                    padding: '10px 0 0 10px',
                    borderTop: '1px solid #eee',
                    display: 'none',
                    flexWrap: 'wrap',
                    position: 'relative',
                }}
            />
        </div>
    );
}
