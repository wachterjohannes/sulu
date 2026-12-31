import React, {Fragment} from 'react';
import {action, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import ViewOverlay from '../../containers/ViewOverlay';
import List from '../List';
import type {ViewProps} from '../../containers/ViewRenderer';
import type {AttributeMap} from '../../services/Router';
import type {IObservableValue} from 'mobx';
import type {ComponentRef} from 'react';

type OpenedOverlay = {
    attributes: AttributeMap,
    title: string,
    view: string,
};

interface ViewOverlayListSelf {
    locale: IObservableValue<string>,
    listRef: ComponentRef<typeof List> | null | undefined,
    openedOverlay: OpenedOverlay | null | undefined,
    getRouterAttributesToOverlayFormRequest: () => AttributeMap,
    handleItemAdd: (parentId?: string | number | null | undefined) => void,
    handleItemClick: (itemId: string | number) => void,
    handleOverlayClose: () => void,
    setListRef: (listRef?: ComponentRef<typeof List> | null | undefined) => void,
}

const ViewOverlayList = extendable(function ViewOverlayList(props: ViewProps, self: ViewOverlayListSelf) {
    const {addOverlayView, editOverlayView, overlaySize} = props.route.options;
    const {openedOverlay} = self;

    return (
        <Fragment>
            <List
                {...props}
                locale={self.locale}
                onItemAdd={addOverlayView && self.handleItemAdd}
                onItemClick={editOverlayView && self.handleItemClick}
                ref={self.setListRef}
            />
            {!!openedOverlay &&
                <ViewOverlay
                    attributes={openedOverlay.attributes}
                    onClose={self.handleOverlayClose}
                    parentRouter={props.router}
                    route={openedOverlay.view}
                    size={overlaySize || 'small'}
                    title={openedOverlay.title}
                />
            }
        </Fragment>
    );
}, {
    setup(self) {
        self.locale = observable.box<string>() as IObservableValue<string>;

        self.handleItemAdd = action((parentId) => {
            const {addOverlayTitle, addOverlayView} = self.props.route.options;

            self.openedOverlay = {
                attributes: {
                    ...self.getRouterAttributesToOverlayFormRequest(),
                    locale: self.locale.get(),
                    ...(parentId !== undefined ? {parentId} : {}),
                },
                title: translate(addOverlayTitle || 'sulu_admin.create'),
                view: addOverlayView,
            };
        });

        self.handleItemClick = action((itemId) => {
            const {editOverlayTitle, editOverlayView} = self.props.route.options;

            self.openedOverlay = {
                attributes: {
                    ...self.getRouterAttributesToOverlayFormRequest(),
                    id: itemId,
                    locale: self.locale.get(),
                },
                title: translate(editOverlayTitle || 'sulu_admin.edit'),
                view: editOverlayView,
            };
        });

        self.handleOverlayClose = action(() => {
            self.openedOverlay = undefined;

            if (self.listRef) {
                self.listRef.reload();
            }
        });

        self.setListRef = (listRef) => {
            self.listRef = listRef;
        };
    },
    methods: {
        openedOverlay: undefined,

        getRouterAttributesToOverlayFormRequest(): AttributeMap {
            const {
                route: {
                    options: {
                        routerAttributesToOverlayFormRequest = {},
                    },
                },
                router: {
                    attributes,
                },
            } = this.props;

            const overlayViewAttributes: AttributeMap = {};
            Object.keys(toJS(routerAttributesToOverlayFormRequest)).forEach((key) => {
                const overlayViewAttributeName = routerAttributesToOverlayFormRequest[key];
                const attributeName = isNaN(Number(key)) ? key : overlayViewAttributeName;

                overlayViewAttributes[overlayViewAttributeName] = attributes[attributeName];
            });

            return overlayViewAttributes;
        },
    },
    statics: {
        getDerivedRouteAttributes: List.getDerivedRouteAttributes,
    },
});

decorate(ViewOverlayList, {
    openedOverlay: observable,
});

export default ViewOverlayList;
