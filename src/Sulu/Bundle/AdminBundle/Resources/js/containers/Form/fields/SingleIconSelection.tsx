import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import SingleItemSelection from '../../../components/SingleItemSelection';
import {translate} from '../../../utils/Translator';
import SingleListOverlay from '../../SingleListOverlay';
import userStore from '../../../stores/userStore';
import type {FieldTypeProps} from '../../../types';
import type {IObservableValue} from 'mobx';

type Props = FieldTypeProps<string | null | undefined>;

interface SingleIconSelectionSelf {
    readonly locale: IObservableValue<string>,
    overlayOpen: boolean,
    openOverlay(): void,
    closeOverlay(): void,
    handleRemove: () => void,
    handleOverlayConfirm: (value: Record<string, any>) => void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
}

const SingleIconSelection = extendable(function SingleIconSelection(props: Props, self: SingleIconSelectionSelf) {
    const {
        schemaOptions: {
            icon_set: {
                value: iconSet,
            } = {},
        } = {},
        value,
        disabled,
    } = props;

    if (iconSet === undefined) {
        throw new Error('The "icon_set" schema option must be defined!');
    }

    return (
        <Fragment>
            <SingleItemSelection
                disabled={!!disabled}
                emptyText={translate('sulu_admin.single_icon_selection.select')}
                id={value}
                leftButton={{
                    icon: 'su-magic',
                    onClick: self.handleOverlayOpen,
                }}
                onItemClick={self.handleOverlayOpen}
                onRemove={value ? self.handleRemove : undefined}
                value={value}
            >
                {value &&
                    <div>{value}</div>
                }
            </SingleItemSelection>

            <SingleListOverlay
                adapter="icon"
                listKey="icons"
                locale={self.locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                options={
                    {
                        'icon_set': iconSet,
                    }
                }
                preSelectedItem={{'id': value}}
                resourceKey="icons"
                title={translate('sulu_admin.single_icon_selection.select')}
            />
        </Fragment>
    );
}, {
    setup(self) {
        self.handleRemove = () => {
            const {
                onChange,
            } = self.props;

            if (onChange) {
                onChange(undefined);
            }
        };

        self.handleOverlayConfirm = action((value: Record<string, any>) => {
            const {
                onChange,
            } = self.props;

            if (onChange) {
                onChange(value.id);
            }

            self.closeOverlay();
        });

        self.handleOverlayOpen = () => {
            self.openOverlay();
        };

        self.handleOverlayClose = () => {
            self.closeOverlay();
        };
    },
    methods: {
        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
        },

        overlayOpen: false,

        openOverlay() {
            this.overlayOpen = true;
        },

        closeOverlay() {
            this.overlayOpen = false;
        },
    },
});

decorate(SingleIconSelection, {
    locale: computed,
    overlayOpen: observable,
    openOverlay: action,
    closeOverlay: action,
});

export default SingleIconSelection;
