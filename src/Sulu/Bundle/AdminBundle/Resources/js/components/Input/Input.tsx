import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import CharacterCounter from '../CharacterCounter';
import Icon from '../Icon';
import Loader from '../Loader';
import SegmentCounter from '../SegmentCounter';
import inputStyles from './input.scss';
import type {InputProps} from './types';
import type {FocusEvent, KeyboardEvent, SyntheticEvent} from 'react';

const LOADER_SIZE = 20;

type Props = InputProps<string | number | null | undefined>;

interface InputSelf {
    handleChange: (event: SyntheticEvent<HTMLInputElement>) => void,
    handleFocus: (event: FocusEvent<HTMLInputElement>) => void,
    handleKeyPress: (event: KeyboardEvent<HTMLInputElement>) => void,
    setInputContainerRef: (ref?: any | null | undefined) => void,
    setInputRef: (ref?: HTMLInputElement | null | undefined) => void,
}

export default extendable(function Input(props: Props, self: InputSelf) {
    const {
        alignment,
        autocomplete,
        autoFocus,
        collapsed,
        disabled,
        headline,
        icon,
        iconClassName,
        iconStyle,
        id,
        inputClass,
        inputContainerRef,
        inputMode,
        inputRef,
        loading,
        max,
        maxCharacters,
        maxSegments,
        min,
        name,
        onBlur,
        onClearClick,
        onIconClick,
        onKeyPress,
        placeholder,
        segmentDelimiter,
        skin,
        step,
        type,
        valid,
        value,
    } = props;

    const inputContainerClass = classNames(
        inputStyles.input,
        skin && inputStyles[skin],
        alignment && inputStyles[alignment],
        {
            [inputStyles.error]: !valid,
            [inputStyles.disabled]: disabled,
            [inputStyles.collapsed]: collapsed,
            [inputStyles.hasAppendIcon]: onClearClick,
            [inputStyles.headline]: headline,
        }
    );

    const iconClass = classNames(
        inputStyles.icon,
        skin && inputStyles[skin],
        iconClassName,
        {
            [inputStyles.iconClickable]: (!!icon && !!onIconClick),
            [inputStyles.collapsed]: collapsed,
        }
    );

    const prependContainerClass = classNames(
        inputStyles.prependedContainer,
        skin && inputStyles[skin],
        {
            [inputStyles.collapsed]: collapsed,
        }
    );

    return (
        <>
            <div
                className={inputContainerClass}
                ref={inputContainerRef ? self.setInputContainerRef : undefined}
            >
                {!loading && icon &&
                    <div className={prependContainerClass}>
                        <Icon
                            className={iconClass}
                            name={icon}
                            onClick={onIconClick}
                            style={iconStyle}
                        />
                    </div>
                }

                {loading &&
                    <div className={prependContainerClass}>
                        <Loader size={LOADER_SIZE} />
                    </div>
                }

                <input
                    autoComplete={autocomplete}
                    autoFocus={autoFocus}
                    className={inputClass}
                    disabled={disabled}
                    id={id}
                    inputMode={inputMode}
                    max={max ?? undefined}
                    min={min ?? undefined}
                    name={name}
                    onBlur={onBlur}
                    onChange={self.handleChange}
                    onFocus={self.handleFocus}
                    onKeyPress={onKeyPress ? self.handleKeyPress : undefined}
                    placeholder={placeholder}
                    ref={inputRef ? self.setInputRef : undefined}
                    step={step ?? undefined}
                    type={type}
                    value={value ?? ''}
                />

                {!collapsed && !!value && onClearClick &&
                    <div className={inputStyles.appendContainer}>
                        <Icon
                            className={iconClass}
                            name="su-times"
                            onClick={onClearClick}
                            style={iconStyle}
                        />
                    </div>
                }
            </div>
            {maxCharacters &&
                <CharacterCounter max={maxCharacters} value={value} />
            }
            {segmentDelimiter && maxSegments &&
                <SegmentCounter
                    delimiter={segmentDelimiter}
                    max={maxSegments}
                    value={value ? value.toString() : undefined}
                />
            }
        </>
    );
}, {
    defaultProps: {
        alignment: 'left',
        autoFocus: false,
        collapsed: false,
        disabled: false,
        skin: 'default',
        type: 'text',
        valid: true,
    },
    setup(self) {
        self.setInputRef = (ref) => {
            self.props.inputRef?.(ref);
        };

        self.setInputContainerRef = (ref) => {
            self.props.inputContainerRef?.(ref);
        };

        self.handleChange = (event) => self.props.onChange(event.currentTarget.value || undefined, event);

        self.handleFocus = (event) => self.props.onFocus?.(event);

        self.handleKeyPress = (event) => self.props.onKeyPress?.(event.key || undefined, event);
    },
});
