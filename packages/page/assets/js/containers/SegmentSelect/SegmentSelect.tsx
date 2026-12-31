import React, {Fragment} from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import webspaceStore from '../../stores/webspaceStore';
import WebspaceSegmentSelect from './WebspaceSegmentSelect';
import type {Webspace} from '../../stores/webspaceStore/types';
import type {Value} from './types';

type Props = {
    disabled: boolean | null | undefined,
    onChange: (value: Value) => void,
    value: Value | null | undefined,
    webspace: string | null | undefined,
};

type Self = {
    get visibleWebspaces(): Array<Webspace>,
    handleWebspaceSegmentChange: (webspaceKey: string, segment?: string | null | undefined) => void,
};

const SegmentSelect = extendable(function SegmentSelect({disabled, value}: Props, self: Self) {
    return (
        <Fragment>
            {self.visibleWebspaces.map((webspace) => {
                return (
                    <WebspaceSegmentSelect
                        disabled={!!disabled}
                        key={webspace.key}
                        onChange={self.handleWebspaceSegmentChange}
                        value={value ? value[webspace.key] : undefined}
                        webspace={webspace}
                        webspaceNameVisible={self.visibleWebspaces.length > 1}
                    />
                );
            })}
        </Fragment>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleWebspaceSegmentChange = (webspaceKey, segment) => {
            const {onChange, value} = self.props;

            onChange({...value, [webspaceKey]: segment});
        };
    },
    methods: {
        get visibleWebspaces(): Array<Webspace> {
            const {webspace} = this.props;

            // we want to select a segment for each webspace on webspace-independent objects like articles
            const matchingWebspaces: Array<Webspace> = webspace
                ? [webspaceStore.getWebspace(webspace)]
                : webspaceStore.grantedWebspaces;

            return matchingWebspaces.filter((webspace) => webspace.segments.length > 0);
        },
    },
});

decorate(SegmentSelect, {
    visibleWebspaces: computed,
});

export default SegmentSelect;
