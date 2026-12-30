import React from 'react';
import Radio from './Radio';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
    disabled: boolean,
    onChange?: (value?: string | null | undefined | number) => void,
    value: string,
};

export default class RadioGroup extends React.PureComponent<Props> {
    static defaultProps = {
        disabled: false,
    };

    render() {
        return (
            <div className={this.props.className}>
                {React.Children.map(this.props.children, (child) => {
                    return React.cloneElement(child, {
                        checked: !!this.props.value && child.props.value === this.props.value,
                        disabled: this.props.disabled,
                        onChange: this.props.onChange,
                    });
                })}
            </div>
        );
    }
}
