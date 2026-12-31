import React, {Fragment} from 'react';
import {action, autorun, computed, decorate, observable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import Loader from '../../../components/Loader';
import ResourceRequester from '../../../services/ResourceRequester';
import {translate} from '../../../utils/Translator';
import type {FieldTypeProps} from '../../../types';

interface ChangelogLineSelf {
    changer: Record<string, any> | null | undefined,
    creator: Record<string, any> | null | undefined,
    changerLoaded: boolean,
    creatorLoaded: boolean,
    changerDisposer: () => void,
    creatorDisposer: () => void,
    loadChanger: () => void,
    loadCreator: () => void,
    setChanger(changer?: Record<string, any> | null | undefined): void,
    setCreator(creator?: Record<string, any> | null | undefined): void,
    readonly changerId: unknown,
    readonly creatorId: unknown,
    readonly changerFullName: string | undefined,
    readonly changed: string | undefined,
    readonly creatorFullName: string | undefined,
    readonly created: string | undefined,
}

const ChangelogLine = extendable(function ChangelogLine(props: FieldTypeProps<undefined>, self: ChangelogLineSelf) {
    if (!self.changerLoaded || !self.creatorLoaded) {
        return (
            <Loader />
        );
    }

    return (
        <Fragment>
            <p>
                {translate(
                    'sulu_admin.changelog_line_changer',
                    {changer: String(self.changerFullName), changed: self.changed}
                )}
            </p>
            <p>
                {translate(
                    'sulu_admin.changelog_line_creator',
                    {creator: String(self.creatorFullName), created: self.created}
                )}
            </p>
        </Fragment>
    );
}, {
    setup(self) {
        self.loadChanger = () => {
            if (typeof self.changerId !== 'number') {
                self.setChanger(undefined);
                return;
            }

            ResourceRequester.get('users', {id: self.changerId})
                .then(action((changer) => {
                    self.setChanger(changer);
                }))
                .catch(action((error) => {
                    if (error.status !== 404) {
                        return Promise.reject(error);
                    }

                    self.setChanger(undefined);
                }));
        };

        self.loadCreator = () => {
            if (typeof self.creatorId !== 'number') {
                self.setCreator(undefined);
                return;
            }

            ResourceRequester.get('users', {id: self.creatorId})
                .then(action((creator) => {
                    self.setCreator(creator);
                }))
                .catch(action((error) => {
                    if (error.status !== 404) {
                        return Promise.reject(error);
                    }

                    self.setCreator(undefined);
                }));
        };
    },
    methods: {
        changer: undefined as Record<string, any> | null | undefined,

        creator: undefined as Record<string, any> | null | undefined,

        changerLoaded: false,

        creatorLoaded: false,

        componentDidMount() {
            this.changerDisposer = autorun(this.loadChanger);
            this.creatorDisposer = autorun(this.loadCreator);
        },

        componentWillUnmount() {
            this.changerDisposer();
            this.creatorDisposer();
        },

        setChanger(changer?: Record<string, any> | null | undefined) {
            this.changer = changer;
            this.changerLoaded = true;
        },

        setCreator(creator?: Record<string, any> | null | undefined) {
            this.creator = creator;
            this.creatorLoaded = true;
        },

        get changerId(): unknown {
            return this.props.formInspector.getValueByPath('/changer');
        },

        get creatorId(): unknown {
            return this.props.formInspector.getValueByPath('/creator');
        },

        get changerFullName(): string | undefined {
            return this.changer ? this.changer.fullName : undefined;
        },

        get changed(): string | undefined {
            const {formInspector} = this.props;
            const changed = formInspector.getValueByPath('/changed');
            if (typeof changed !== 'string') {
                return undefined;
            }

            return (new Date(changed)).toLocaleString();
        },

        get creatorFullName(): string | undefined {
            return this.creator ? this.creator.fullName : undefined;
        },

        get created(): string | undefined {
            const {formInspector} = this.props;
            const created = formInspector.getValueByPath('/created');
            if (typeof created !== 'string') {
                return undefined;
            }

            return (new Date(created)).toLocaleString();
        },
    },
});

decorate(ChangelogLine, {
    changer: observable,
    creator: observable,
    changerLoaded: observable,
    creatorLoaded: observable,
    setChanger: action,
    setCreator: action,
    changerId: computed,
    creatorId: computed,
    changerFullName: computed,
    changed: computed,
    creatorFullName: computed,
    created: computed,
});

export default ChangelogLine;
