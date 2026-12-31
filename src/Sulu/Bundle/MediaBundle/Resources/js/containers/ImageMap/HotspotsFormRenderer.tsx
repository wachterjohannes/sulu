import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {translate} from 'sulu-admin-bundle/utils';
import {Form, Icon, SingleSelect, Tabs} from 'sulu-admin-bundle/components';
import {computed, decorate} from 'mobx';
import Button from './Button';
import hotspotsFormRendererStyles from './hotspotsFormRenderer.scss';
import type {Hotspot} from './types';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode | null | undefined,
    disabled: boolean,
    onHotspotAdd: () => void,
    onHotspotRemove: (index: number) => void,
    onHotspotSelect: (index: number) => void,
    onHotspotTypeChange: (index: number, type: string) => void,
    onTypeChange: (index: number, type: string) => void,
    selectedIndex: number,
    types: {[key: string]: string},
    value: Array<Hotspot>,
};

const AVAILABLE_HOTSPOT_TYPES = {
    circle: 'sulu_media.circle',
    point: 'sulu_media.point',
    rectangle: 'sulu_media.rectangle',
};

interface HotspotsFormRendererSelf {
    readonly selectedHotspot: Hotspot,
    handleTypeChange: (type: string) => void,
    handleHotspotTypeChange: (type: string) => void,
    handleHotspotRemove: () => void,
}

const HotspotsFormRenderer = extendable(function HotspotsFormRenderer(props: Props, self: HotspotsFormRendererSelf) {
    const {children, disabled, onHotspotAdd, onHotspotSelect, selectedIndex, types, value} = props;

    return (
        <Form>
            <Form.Field label={translate('sulu_media.hotspots')}>
                <div className={hotspotsFormRendererStyles.hotspotsFormRenderer}>
                    <div className={hotspotsFormRendererStyles.toolbar}>
                        <Button disabled={disabled} icon="su-plus-circle" onClick={onHotspotAdd} />

                        {!value.length &&
                            <div className={hotspotsFormRendererStyles.emptyTabsLabel}>
                                {translate('sulu_media.add_hotspot')}
                            </div>
                        }

                        <Tabs
                            className={hotspotsFormRendererStyles.tabs}
                            onSelect={onHotspotSelect}
                            selectedIndex={selectedIndex}
                            type="inline"
                        >
                            {value.map((hotspot, index) => (
                                <Tabs.Tab key={index} navigationId={hotspot._id}>{'#' + (index + 1)}</Tabs.Tab>
                            ))}
                        </Tabs>
                    </div>

                    {!!value.length &&
                        <div className={hotspotsFormRendererStyles.content}>
                            <div className={hotspotsFormRendererStyles.settings}>
                                <div className={hotspotsFormRendererStyles.form}>
                                    <Form>
                                        <Form.Field
                                            colSpan={5}
                                            label={translate('sulu_media.hotspot_type')}
                                            required={false}
                                            spaceAfter={1}
                                        >
                                            <SingleSelect
                                                disabled={disabled}
                                                onChange={self.handleHotspotTypeChange}
                                                value={self.selectedHotspot.hotspot
                                                    && self.selectedHotspot.hotspot.type}
                                            >
                                                {Object.keys(AVAILABLE_HOTSPOT_TYPES)
                                                    .map((key) => (
                                                        <SingleSelect.Option key={key} value={key}>
                                                            {translate(AVAILABLE_HOTSPOT_TYPES[key])}
                                                        </SingleSelect.Option>
                                                    ))}
                                            </SingleSelect>
                                        </Form.Field>

                                        {Object.keys(types).length > 1 &&
                                            <Form.Field
                                                colSpan={5}
                                                label={translate('sulu_media.form_type')}
                                                required={false}
                                                spaceAfter={1}
                                            >
                                                <SingleSelect
                                                    disabled={disabled}
                                                    onChange={self.handleTypeChange}
                                                    value={self.selectedHotspot.type}
                                                >
                                                    {Object.entries(types).map(([key, value]) => (
                                                        <SingleSelect.Option key={key} value={key}>
                                                            {value}
                                                        </SingleSelect.Option>
                                                    ))}
                                                </SingleSelect>
                                            </Form.Field>
                                        }
                                    </Form>
                                </div>

                                <button
                                    className={hotspotsFormRendererStyles.removeButton}
                                    disabled={disabled}
                                    onClick={self.handleHotspotRemove}
                                    type="button"
                                >
                                    <Icon name="su-trash-alt" />
                                </button>
                            </div>

                            {children}
                        </div>
                    }
                </div>
            </Form.Field>
        </Form>
    );
}, {
    setup(self) {
        self.handleTypeChange = (type: string) => {
            const {onTypeChange, selectedIndex} = self.props;

            onTypeChange(selectedIndex, type);
        };

        self.handleHotspotTypeChange = (type: string) => {
            const {onHotspotTypeChange, selectedIndex} = self.props;

            onHotspotTypeChange(selectedIndex, type);
        };

        self.handleHotspotRemove = () => {
            const {onHotspotRemove, selectedIndex} = self.props;

            onHotspotRemove(selectedIndex);
        };
    },
    methods: {
        get selectedHotspot(): Hotspot {
            const {value, selectedIndex} = this.props;

            return value[selectedIndex];
        },
    },
});

decorate(HotspotsFormRenderer, {
    selectedHotspot: computed,
});

export default HotspotsFormRenderer;
