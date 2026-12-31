import React, {Fragment} from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import suggestionStyles from './suggestion.scss';
import type {ReactNode} from 'react';

type Props = {
    children: string | ((highlight: (text: string) => ReactNode) => ReactNode),
    icon?: string,
    minWidth: number,
    onSelect: (value: Record<string, any>) => void,
    query: string | null | undefined,
    value: Record<string, any>,
};

export default extendable(function Suggestion(props: Props, self) {
    const {
        minWidth,
        icon,
        children,
    } = props;

    return (
        <li
            className={suggestionStyles.suggestionItem}
            style={{minWidth: minWidth + 'px'}}
        >
            <button
                className={suggestionStyles.suggestion}
                onClick={self.handleClick}
                type="button"
            >
                {icon &&
                    <Icon
                        className={suggestionStyles.icon}
                        name={icon}
                    />
                }
                {typeof children === 'string' &&
                    self.highlightMatchingTextPart(children)
                }
                {typeof children === 'function' &&
                    children(self.highlightMatchingTextPart)
                }
            </button>
        </li>
    );
}, {
    defaultProps: {
        minWidth: 0,
        query: '',
    },
    setup(self) {
        self.highlightMatchingTextPart = (text: string) => {
            if (!text) {
                return null;
            }

            if (!self.props.query) {
                return text;
            }

            let matcher;
            let splittedText;
            let highlightedWords: Array<string> | null = [];
            try {
                // try to match all highlighted parts using case insensitive regular expression
                matcher = new RegExp(self.props.query, 'gi');
                splittedText = text.split(matcher);
                highlightedWords = text.match(matcher);
            } catch (e) {
                // fallback to highlight first exact match if given query is an invalid regular expression like "*"
                splittedText = text.split(self.props.query);
                highlightedWords = [];
                for (let i = 0; i < splittedText.length - 1; i++) {
                    highlightedWords.push(self.props.query);
                }
            }

            return (
                <span>
                    {splittedText.map((splitText, index) => {
                        return (
                            <Fragment key={'suggestion.' + index}>
                                {splitText}
                                {highlightedWords && highlightedWords[index]
                                    ? <strong>{highlightedWords[index]}</strong>
                                    : null
                                }
                            </Fragment>
                        );
                    })}
                </span>
            );
        };

        self.handleClick = () => {
            const {
                value,
                onSelect,
            } = self.props;

            if (onSelect) {
                onSelect(value);
            }
        };
    },
});
