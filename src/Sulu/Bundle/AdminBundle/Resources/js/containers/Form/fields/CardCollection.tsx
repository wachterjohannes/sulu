import React, {Fragment} from 'react';
import {action, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../../compat/extendable';
import CardCollectionComponent from '../../../components/CardCollection';
import Overlay from '../../../components/Overlay';
import Form, {memoryFormStoreFactory} from '../../../containers/Form';
import {translate} from '../../../utils/Translator';
import cardCollectionStyles from './cardCollection.scss';
import type {FormStoreInterface} from '../../../containers/Form';
import type {FieldTypeProps} from '../../../types';
import type {ComponentRef} from 'react';

interface CardCollectionSelf {
    overlayIndex: number | undefined,
    formStore: FormStoreInterface | null | undefined,
    formRef: ComponentRef<typeof Form> | null | undefined,
    setFormRef: (formRef?: ComponentRef<typeof Form> | null | undefined) => void,
    handleAdd: () => void,
    handleEdit: (index: number) => void,
    handleRemove: (index: number) => void,
    handleCloseOverlay: () => void,
    handleConfirm: () => void,
    handleOverlaySubmit: () => void,
    closeFormStore(): void,
}

const CardCollection = extendable(function CardCollection(
    props: FieldTypeProps<Array<Record<string, any>>>,
    self: CardCollectionSelf
) {
    const {
        fieldTypeOptions: {
            addOverlayTitle,
            editOverlayTitle,
            renderCardContent,
        },
        value,
    } = props;

    return (
        <Fragment>
            <CardCollectionComponent onAdd={self.handleAdd} onEdit={self.handleEdit} onRemove={self.handleRemove}>
                {!!value && value.map((card, index) => (
                    <CardCollectionComponent.Card key={index}>
                        {renderCardContent(card)}
                    </CardCollectionComponent.Card>
                ))}
            </CardCollectionComponent>
            <Overlay
                confirmDisabled={!!self.formStore && !self.formStore.dirty}
                confirmText={translate('sulu_admin.ok')}
                onClose={self.handleCloseOverlay}
                onConfirm={self.handleConfirm}
                open={!!self.formStore}
                size="small"
                title={self.overlayIndex !== null
                    ? translate(editOverlayTitle)
                    : translate(addOverlayTitle)
                }
            >
                <div className={cardCollectionStyles.overlay}>
                    {!!self.formStore &&
                        <Form onSubmit={self.handleOverlaySubmit} ref={self.setFormRef} store={self.formStore} />
                    }
                </div>
            </Overlay>
        </Fragment>
    );
}, {
    setup(self) {
        self.setFormRef = (formRef?: ComponentRef<typeof Form> | null | undefined) => {
            self.formRef = formRef;
        };

        self.handleAdd = action(() => {
            const {
                fieldTypeOptions: {
                    jsonSchema,
                    schema,
                },
            } = self.props;

            self.overlayIndex = undefined;
            self.formStore = memoryFormStoreFactory.createFromSchema(schema, jsonSchema);
        });

        self.handleEdit = action((index: number) => {
            const {
                fieldTypeOptions: {
                    jsonSchema,
                    schema,
                },
                value,
            } = self.props;

            if (!value) {
                throw new Error('The index to edit does not exists. This should not happen and is likely a bug.');
            }

            self.overlayIndex = index;
            self.formStore = memoryFormStoreFactory.createFromSchema(schema, jsonSchema, toJS(value[index]));
        });

        self.handleRemove = action((index: number) => {
            const {onChange, value} = self.props;

            if (!value) {
                throw new Error('The index to remove does not exists. This should not happen and is likely a bug.');
            }

            onChange(value.filter((element, elementIndex) => elementIndex !== index));
        });

        self.handleCloseOverlay = action(() => {
            self.closeFormStore();
        });

        self.handleConfirm = () => {
            if (!self.formRef) {
                throw new Error(
                    'The reference to the form does not exist, although the overlay was confirmed.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.formRef.submit();
        };

        self.handleOverlaySubmit = action(() => {
            const {onChange, onFinish, value} = self.props;
            const {formStore} = self;

            if (!formStore) {
                throw new Error(
                    'The formStore does not exist, although it was submitted. '
                    + 'This should nto happen and is likely a bug.'
                );
            }

            if (value === null || value === undefined) {
                onChange([formStore.data]);
            } else if (self.overlayIndex === undefined) {
                onChange([...value, formStore.data]);
            } else {
                onChange(value.map((element, index) => index === self.overlayIndex ? formStore.data : element));
            }

            onFinish();
            self.closeFormStore();
        });

        const {
            fieldTypeOptions: {
                renderCardContent,
                schema,
            } = {},
        } = self.props;

        if (!renderCardContent) {
            throw new Error('The "renderCardContent" field type option must be a function!');
        }

        if (!schema) {
            throw new Error('The "schema" field type option must be a valid schema!');
        }
    },
    methods: {
        overlayIndex: undefined,

        formStore: undefined,

        closeFormStore() {
            if (!this.formStore){
                return;
            }

            this.formStore.destroy();
            this.formStore = undefined;
        },
    },
});

decorate(CardCollection, {
    overlayIndex: observable,
    formStore: observable,
    closeFormStore: action,
});

export default CardCollection;
