import React from 'react';
import {action, autorun, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import Button from '../../components/Button';
import Overlay from '../../components/Overlay';
import ResourceListStore from '../../stores/ResourceListStore';
import {translate} from '../../utils/Translator';
import EditLine from './EditLine';
import editOverlayStyles from './editOverlay.scss';

type Props = {
    displayProperty: string,
    idProperty: string,
    onClose: () => void,
    open: boolean,
    resourceListStore: ResourceListStore,
    title: string | null | undefined,
};

interface EditOverlaySelf {
    data: Array<Record<string, any>>,
    updateDataDisposer: () => void,
    setInputRef: (inputRef?: HTMLInputElement | null | undefined) => void,
    updateData: (data: Array<Record<string, any>>) => void,
    handleEditLineChange: (index: number, value?: string | null | undefined) => void,
    handleEditLineRemove: (index: number) => void,
    handleEditLineAdd: () => void,
    handleConfirm: () => void,
}

const EditOverlay = extendable(function EditOverlay(props: Props, self: EditOverlaySelf) {
    const {displayProperty, onClose, open, resourceListStore, title} = props;

    return (
        <Overlay
            confirmLoading={resourceListStore.loading}
            confirmText={translate('sulu_admin.ok')}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={title || translate('sulu_admin.edit_entries')}
        >
            <div className={editOverlayStyles.overlay}>
                {self.data.map((object, index) => (
                    <EditLine
                        id={index}
                        inputRef={self.setInputRef}
                        key={index}
                        onChange={self.handleEditLineChange}
                        onRemove={self.handleEditLineRemove}
                        value={object[displayProperty]}
                    />
                ))}
                <Button
                    icon="su-plus"
                    onClick={self.handleEditLineAdd}
                    skin="secondary"
                >
                    {translate('sulu_admin.add')}
                </Button>
            </div>
        </Overlay>
    );
}, {
    setup(self) {
        self.setInputRef = (inputRef?: HTMLInputElement | null | undefined) => {
            if (inputRef) {
                inputRef.focus();
            }
        };

        self.updateData = action((data: Array<Record<string, any>>) => {
            self.data = toJS(data);
        });

        self.handleEditLineChange = action((index: number, value?: string | null | undefined) => {
            const {displayProperty} = self.props;
            self.data[index][displayProperty] = value;
        });

        self.handleEditLineRemove = action((index: number) => {
            self.data.splice(index, 1);
        });

        self.handleEditLineAdd = action(() => {
            const {displayProperty} = self.props;
            self.data.push({[displayProperty]: undefined});
        });

        self.handleConfirm = action(() => {
            const {displayProperty, idProperty, onClose, resourceListStore} = self.props;
            const {data} = self;

            const entriesToAdd = data
                .filter((entry, index) => {
                    return data.findIndex(
                        (dataEntry) => dataEntry[displayProperty] == entry[displayProperty]
                    ) === index;
                })
                .filter((entry) => !entry[idProperty]);

            const entriesToDelete = resourceListStore.data
                .filter((entry) => !data.some((dataEntry) => dataEntry[idProperty] === entry[idProperty]));

            const entriesToUpdate = data.filter((dataEntry) => {
                const entry = resourceListStore.data.find((entry) => dataEntry[idProperty] === entry[idProperty]);

                return entry && entry[displayProperty] !== dataEntry[displayProperty];
            });

            if (entriesToDelete.length > 0) {
                resourceListStore.deleteList(entriesToDelete.map((entry) => entry[idProperty]));
            }

            if (entriesToAdd.length > 0 || entriesToUpdate.length > 0) {
                const patchEntries = [...entriesToAdd, ...entriesToUpdate].filter((entry) => entry[displayProperty]);
                resourceListStore.patchList(patchEntries);
            }

            onClose();
        });

        self.updateDataDisposer = autorun(() => self.updateData(self.props.resourceListStore.data));
    },
    methods: {
        data: undefined,

        componentWillUnmount() {
            this.updateDataDisposer();
        },
    },
});

decorate(EditOverlay, {
    data: observable,
});

export default EditOverlay;
