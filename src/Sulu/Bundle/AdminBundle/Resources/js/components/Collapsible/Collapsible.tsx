import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import collapsibleStyles from './collapsible.scss';
import Action from './Action';
import type {ActionConfig} from './types';
import type {ReactNode} from 'react';

type Props = {
    actions: Array<ActionConfig>,
    children: ReactNode,
    expanded: boolean,
    handle?: ReactNode,
    onCollapse?: () => void,
    onExpand?: () => void,
    subtitle?: string,
    title: string,
};

interface CollapsibleSelf {
    readonly collapsible: boolean,
    readonly expanded: boolean,
    handleHeaderClick: () => void,
}

export default extendable(function Collapsible({
    actions,
    children,
    handle,
    subtitle,
    title,
}: Props, self: CollapsibleSelf) {
    const expanded = self.expanded;

    const collapsibleClass = classNames(
        collapsibleStyles.collapsible,
        {
            [collapsibleStyles.expanded]: expanded,
        }
    );

    const headerClass = classNames(
        collapsibleStyles.header,
        {
            [collapsibleStyles.toggleable]: self.collapsible,
        }
    );

    return (
        <section className={collapsibleClass}>
            {handle &&
                <div className={collapsibleStyles.handle}>{handle}</div>
            }
            <div className={collapsibleStyles.content}>
                <header
                    className={headerClass}
                    onClick={self.collapsible ? self.handleHeaderClick : undefined}
                    role="switch"
                >
                    <span className={collapsibleStyles.title}>{title}</span>
                    {subtitle &&
                        <span className={collapsibleStyles.subtitle}>{subtitle}</span>
                    }
                    <div className={collapsibleStyles.spacer} />
                    {actions.map((action, index) => (
                        <Action action={action} key={index} />
                    ))}
                    {self.collapsible &&
                        // No own click handler: the click bubbles to the header, which toggles.
                        <button
                            aria-expanded={expanded}
                            className={collapsibleStyles.toggle}
                            type="button"
                        >
                            <Icon name={expanded ? 'su-collapse-vertical' : 'su-expand-vertical'} />
                        </button>
                    }
                </header>
                {expanded &&
                    <article className={collapsibleStyles.children}>{children}</article>
                }
            </div>
        </section>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        actions: [],
        expanded: false,
    },
    setup(self) {
        self.handleHeaderClick = () => {
            const {onCollapse, onExpand} = self.props;

            if (self.expanded) {
                if (onCollapse) {
                    onCollapse();
                }
            } else if (onExpand) {
                onExpand();
            }
        };
    },
    methods: {
        get collapsible(): boolean {
            const {onCollapse, onExpand} = this.props;

            return !!onCollapse && !!onExpand;
        },

        get expanded(): boolean {
            return this.props.expanded || !this.collapsible;
        },
    },
});
