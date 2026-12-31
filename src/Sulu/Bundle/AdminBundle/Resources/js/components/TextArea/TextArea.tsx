import React, {Fragment} from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import CharacterCounter from '../CharacterCounter';
import textAreaStyles from './textArea.scss';

type Props = {
    disabled: boolean,
    id?: string,
    maxCharacters?: number,
    name?: string,
    onBlur?: () => void,
    onChange: (arg0?: string | null | undefined) => void,
    onFocus?: (event: React.FocusEvent<HTMLTextAreaElement>) => void,
    placeholder?: string,
    rows?: number,
    valid: boolean,
    value: string | null | undefined,
};

interface TextAreaSelf {
    handleBlur: () => void,
    handleChange: (event: React.SyntheticEvent<HTMLTextAreaElement>) => void,
    handleFocus: (event: React.FocusEvent<HTMLTextAreaElement>) => void,
    props: Props,
}

export default extendable(function TextArea({
    id,
    disabled,
    maxCharacters,
    name,
    placeholder,
    rows,
    value,
    valid,
}: Props, self: TextAreaSelf) {
    const textareaClass = classNames(
        textAreaStyles.textArea,
        {
            [textAreaStyles.error]: !valid,
            [textAreaStyles.disabled]: disabled,
        }
    );

    return (
        <Fragment>
            <textarea
                className={textareaClass}
                disabled={disabled}
                id={id}
                name={name}
                onBlur={self.handleBlur}
                onChange={self.handleChange}
                onFocus={self.handleFocus}
                placeholder={placeholder}
                rows={rows}
                value={value || ''}
            />
            {maxCharacters &&
                <CharacterCounter max={maxCharacters} value={value} />
            }
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        valid: true,
    },
    setup(self) {
        self.handleChange = (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
            self.props.onChange(event.currentTarget.value || undefined);
        };

        self.handleBlur = () => {
            const {onBlur} = self.props;

            if (onBlur) {
                onBlur();
            }
        };

        self.handleFocus = (event: React.FocusEvent<HTMLTextAreaElement>) => {
            const {onFocus} = self.props;

            if (onFocus) {
                onFocus(event);
            }
        };
    },
});
