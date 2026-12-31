import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Overlay} from 'sulu-admin-bundle/components';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import ImageFocusPoint from '../../components/ImageFocusPoint';
import focusPointOverlayStyles from './focusPointOverlay.scss';
import type {Point} from '../../components/ImageFocusPoint';

type Props = {
    onClose: () => void,
    onConfirm: () => void,
    open: boolean,
    resourceStore: ResourceStore,
};

interface FocusPointOverlaySelf {
    focusPointX: number,
    focusPointY: number,
    resourceStore: ResourceStore | null | undefined,
    readonly confirmDisabled: boolean,
    updateFocusPoint: () => void,
    handleClose: () => void,
    handleConfirm: () => void,
    handleFocusPointChange: (point: Point) => void,
}

const FocusPointOverlay = extendable(function FocusPointOverlay(props: Props, self: FocusPointOverlaySelf) {
    const {open} = props;

    return (
        <Overlay
            confirmDisabled={self.confirmDisabled}
            confirmLoading={!!self.resourceStore && self.resourceStore.saving}
            confirmText={translate('sulu_admin.save')}
            onClose={self.handleClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="large"
            title={translate('sulu_media.set_focus_point')}
        >
            <div className={focusPointOverlayStyles.focusPointContainer}>
                {!!self.resourceStore &&
                    <ImageFocusPoint
                        image={
                            self.resourceStore.data.adminUrl
                                ? self.resourceStore.data.adminUrl
                                : self.resourceStore.data.url
                        }
                        onChange={self.handleFocusPointChange}
                        value={{x: self.focusPointX, y: self.focusPointY}}
                    />
                }
            </div>
        </Overlay>
    );
}, {
    setup(self) {
        self.updateFocusPoint = action(() => {
            const {resourceStore} = self.props;
            const {focusPointX = 1, focusPointY = 1} = resourceStore.data;

            self.focusPointX = focusPointX;
            self.focusPointY = focusPointY;
        });

        self.handleClose = () => {
            self.props.onClose();
        };

        self.handleConfirm = () => {
            const {resourceStore} = self;

            if (!resourceStore) {
                throw new Error('There is no resourceStore defined! This should not happen and is likely a bug.');
            }

            resourceStore.change('focusPointX', self.focusPointX);
            resourceStore.change('focusPointY', self.focusPointY);

            resourceStore.save().then(() => {
                self.props.resourceStore.set('focusPointX', self.focusPointX);
                self.props.resourceStore.set('focusPointY', self.focusPointY);
                self.props.onConfirm();
            });
        };

        self.handleFocusPointChange = action((point: Point) => {
            self.focusPointX = point.x;
            self.focusPointY = point.y;
        });

        self.updateFocusPoint();
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            if (!prevProps.open && this.props.open) {
                this.resourceStore = this.props.resourceStore.clone();
                this.updateFocusPoint();
            }

            if (prevProps.open && !this.props.open && this.resourceStore) {
                this.resourceStore.destroy();
                this.resourceStore = undefined;
            }
        },

        get confirmDisabled(): boolean {
            const {
                resourceStore: {
                    data: {
                        focusPointX,
                        focusPointY,
                    },
                },
            } = this.props;

            return this.focusPointX === focusPointX && this.focusPointY === focusPointY;
        },
    },
});

decorate(FocusPointOverlay, {
    focusPointX: observable,
    focusPointY: observable,
    resourceStore: observable,
    confirmDisabled: computed,
    componentDidUpdate: action,
});

export default FocusPointOverlay;
