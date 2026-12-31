import React from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {observable} from 'mobx';
import fieldTypeDefaultProps from '../../../utils/TestHelper/fieldTypeDefaultProps';
import ResourceRequester from '../../../services/ResourceRequester';
import DeleteDependantResourcesDialog from '../../DeleteDependantResourcesDialog';
import DeleteReferencedResourceDialog from '../../DeleteReferencedResourceDialog';
import FieldBlocks from '../../FieldBlocks';
import FieldRenderer from '../../FieldBlocks/FieldRenderer';
import FormOverlay from '../../FormOverlay';
import ProfileFormOverlay from '../../ProfileFormOverlay';
import ResourceCheckboxGroup from '../../ResourceCheckboxGroup';
import ResourceMultiSelect from '../../ResourceMultiSelect';
import ResourceSingleSelect from '../../ResourceSingleSelect';
import EditLine from '../../ResourceSingleSelect/EditLine';
import EditOverlay from '../../ResourceSingleSelect/EditOverlay';
import smartContentConfigStore from '../../SmartContent/stores/smartContentConfigStore';
import Field from '../Field';
import Form from '../Form';
import FormInspector from '../FormInspector';
import GhostDialog from '../GhostDialog';
import MissingTypeDialog from '../MissingTypeDialog';
import Renderer from '../Renderer';
import Section from '../Section';
import CardCollection from '../fields/CardCollection';
import ChangelogLine from '../fields/ChangelogLine';
import Checkbox from '../fields/Checkbox';
import DatePicker from '../fields/DatePicker';
import Heading from '../fields/Heading';
import Input from '../fields/Input';
import NumberField from '../fields/Number';
import PasswordConfirmation from '../fields/PasswordConfirmation';
import QRCode from '../fields/QRCode';
import Select from '../fields/Select';
import Selection from '../fields/Selection';
import SingleIconSelection from '../fields/SingleIconSelection';
import SingleSelect from '../fields/SingleSelect';
import SingleSelection from '../fields/SingleSelection';
import SmartContent from '../fields/SmartContent';
import TextArea from '../fields/TextArea';
import TextEditor from '../fields/TextEditor';
import Url from '../fields/Url';
import fieldRegistry from '../registries/fieldRegistry';
import MemoryFormStore from '../stores/MemoryFormStore';

jest.mock('../../../utils/Translator');
jest.mock('../../../services/ResourceRequester', () => ({
    get: jest.fn(() => new Promise(() => {})),
    getList: jest.fn(() => new Promise(() => {})),
}));
jest.mock('../stores/metadataStore', () => ({
    getJsonSchema: jest.fn(() => Promise.resolve({})),
    getSchema: jest.fn(() => Promise.resolve({})),
    getSchemaTypes: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../../SmartContent', () => ({
    __esModule: true,
    default: ({defaultValue}: any) => <p>{defaultValue}</p>,
    SmartContentStore: jest.fn(function(this: any) {
        this.start = jest.fn();
        this.destroy = jest.fn();
    }),
    smartContentConfigStore: jest.requireActual('../../SmartContent/stores/smartContentConfigStore').default,
}));
jest.mock('../../SingleListOverlay', () => () => null);
jest.mock('../../TextEditor', () => function TextEditor({onFocus}: any) {
    return <input onFocus={onFocus} />;
});

const formStore = new MemoryFormStore({}, {});
const field = {...fieldTypeDefaultProps, formInspector: new FormInspector(formStore)};
const resourceProps = {displayProperty: 'name', onChange: jest.fn(), resourceKey: 'test'};
const rendererProps = {
    data: {},
    dataPath: '',
    formInspector: field.formInspector,
    onChange: jest.fn(),
    onFieldFinish: jest.fn(),
    onFinish: jest.fn(),
    onSuccess: undefined,
    router: undefined,
    schemaPath: '',
    value: {},
};
const values = {name: 'values', value: [{name: 'mr', title: 'Mister'}]};
const noop = () => {};
const click = (text: string) => () => userEvent.click(screen.getByText(text));
const input = () => screen.getByRole('textbox');

beforeEach(() => {
    (ResourceRequester.getList as jest.Mock).mockClear();
    smartContentConfigStore.setConfig({pages: {sorting: [], types: []} as any});
    fieldRegistry.clear();
    fieldRegistry.add('text_line', Input);
});

type Override = (Base: any, override: jest.Mock) => any;

// the classes of extensions override one member, which has to be used instead of the original
test.each<[string, any, Record<string, any>, Override, () => unknown]>([
    ['Field', Field, {...rendererProps, name: 'title', schema: {type: 'text_line'}},
        (Base, override) => class extends Base {
            get visible() {
                return override();
            }
        }, noop],
    ['Section', Section, {...rendererProps, name: 'title', schema: {type: 'section'}},
        (Base, override) => class extends Base {
            get visible() {
                return override();
            }
        }, noop],
    ['Renderer', Renderer, {...rendererProps, schema: {title: {type: 'text_line'}}},
        (Base, override) => class extends Base {
            renderField() {
                return override();
            }
        }, noop],
    ['FieldRenderer', FieldRenderer, {...rendererProps, index: 1, schema: {title: {type: 'text_line'}}},
        (Base, override) => class extends Base {
            handleChange = override;
        }, () => userEvent.type(input(), 'a')],
    ['Form', Form, {onSubmit: jest.fn(), store: new MemoryFormStore({}, {title: {type: 'text_line'}})},
        (Base, override) => class extends Base {
            handleFieldFinish = override;
        }, () => fireEvent.blur(input())],
    ['GhostDialog', GhostDialog, {locales: ['en'], onCancel: jest.fn(), onConfirm: jest.fn(), open: true},
        (Base, override) => class extends Base {
            handleCancel = override;
        }, click('sulu_admin.no')],
    ['MissingTypeDialog', MissingTypeDialog, {onCancel: jest.fn(), onConfirm: jest.fn(), open: true, types: {}},
        (Base, override) => class extends Base {
            handleCancel = override;
        }, click('sulu_admin.cancel')],
    ['Input', Input, field,
        (Base, override) => class extends Base {
            handleBlur = override;
        }, () => fireEvent.blur(input())],
    ['TextArea', TextArea, field,
        (Base, override) => class extends Base {
            handleFocus = override;
        }, () => fireEvent.focus(input())],
    ['TextEditor', TextEditor, field,
        (Base, override) => class extends Base {
            handleFocus = override;
        }, () => fireEvent.focus(input())],
    ['Url', Url, field,
        (Base, override) => class extends Base {
            handleBlur = override;
        }, () => fireEvent.blur(input())],
    ['QRCode', QRCode, field,
        (Base, override) => class extends Base {
            handleBlur = override;
        }, () => fireEvent.blur(input())],
    ['PasswordConfirmation', PasswordConfirmation, field,
        (Base, override) => class extends Base {
            handleChange = override;
        }, async() => {
            for (const element of document.querySelectorAll('input')) {
                await userEvent.type(element, 'secret');
            }
        }],
    ['Number', NumberField, field,
        (Base, override) => class extends Base {
            get max() {
                return override();
            }
        }, noop],
    ['Heading', Heading, field,
        (Base, override) => class extends Base {
            get label() {
                return override();
            }
        }, noop],
    ['Checkbox', Checkbox, field,
        (Base, override) => class extends Base {
            handleChange = override;
        }, () => userEvent.click(screen.getByRole('checkbox'))],
    ['DatePicker', DatePicker, {...field, fieldTypeOptions: {dateFormat: true, timeFormat: false}, value: '2024-01-01'},
        (Base, override) => class extends Base {
            get format() {
                return override() || 'YYYY-MM-DD';
            }
        }, noop],
    ['Select', Select, field,
        (Base, override) => class extends Base {
            get values() {
                return override() || [];
            }
        }, noop],
    ['SingleSelect', SingleSelect, {...field, schemaOptions: {values}},
        (Base, override) => class extends Base {
            handleChange = override;
        }, async() => {
            await userEvent.click(screen.getByRole('button'));
            await userEvent.click(screen.getByText('Mister'));
        }],
    ['Selection', Selection, {...field, fieldTypeOptions: {default_type: 'list_overlay', resource_key: 'test'}},
        (Base, override) => class extends Base {
            renderListOverlay() {
                return override();
            }
        }, noop],
    ['SingleSelection', SingleSelection,
        {...field, fieldTypeOptions: {default_type: 'single_select', resource_key: 'test'}},
        (Base, override) => class extends Base {
            renderSingleSelect() {
                return override();
            }
        }, noop],
    ['SingleIconSelection', SingleIconSelection,
        {...field, schemaOptions: {icon_set: {name: 'icon_set', value: 'test'}}, value: 'icon'},
        (Base, override) => class extends Base {
            handleRemove = override;
        }, () => userEvent.click(screen.getByLabelText('su-trash-alt'))],
    ['SmartContent', SmartContent, field,
        (Base, override) => class extends Base {
            get defaultValue() {
                return override();
            }
        }, noop],
    ['CardCollection', CardCollection, {...field, fieldTypeOptions: {renderCardContent: jest.fn(), schema: {}}},
        (Base, override) => class extends Base {
            handleAdd = override;
        }, () => userEvent.click(screen.getByRole('button'))],
    ['ChangelogLine', ChangelogLine, field,
        (Base, override) => class extends Base {
            loadChanger = override;
        }, noop],
    ['FieldBlocks', FieldBlocks,
        {...field, defaultType: 'default', types: {default: {form: {}, title: 'Default'}}},
        (Base, override) => class extends Base {
            get addButtonText() {
                return override();
            }
        }, noop],
    ['FormOverlay', FormOverlay,
        {confirmText: 'Save', formStore, onClose: jest.fn(), onConfirm: jest.fn(), open: true, title: 'Test'},
        (Base, override) => class extends Base {
            handleOverlayConfirm = override;
        }, click('Save')],
    ['ProfileFormOverlay', ProfileFormOverlay, {onClose: jest.fn(), open: true},
        (Base, override) => class extends Base {
            updateFormStoreInstance() {
                override();
            }
        }, noop],
    ['ResourceMultiSelect', ResourceMultiSelect, resourceProps,
        (Base, override) => class extends Base {
            constructor(props: any) {
                super(props);
                this.resourceListStore = {data: [{id: 1, name: 'Mister'}], loading: false};
            }

            handleChange = override;
        }, async() => {
            await userEvent.click(screen.getByRole('button'));
            await userEvent.click(screen.getByText('Mister'));
        }],
    ['ResourceCheckboxGroup', ResourceCheckboxGroup, resourceProps,
        (Base, override) => class extends Base {
            constructor(props: any) {
                super(props);
                this.resourceListStore = {data: [{id: 1, name: 'Mister'}], loading: false};
            }

            handleChange = override;
        }, () => userEvent.click(screen.getByRole('checkbox'))],
    ['ResourceSingleSelect', ResourceSingleSelect, resourceProps,
        (Base, override) => class extends Base {
            constructor(props: any) {
                super(props);
                this.resourceListStore = {data: [], loading: false};
            }

            get data() {
                return override() || [];
            }
        }, noop],
    ['EditLine', EditLine, {id: 1, onChange: jest.fn(), onRemove: jest.fn(), value: 'a'},
        (Base, override) => class extends Base {
            handleRemove = override;
        }, () => userEvent.click(screen.getByRole('button'))],
    ['EditOverlay', EditOverlay, {
        displayProperty: 'name',
        idProperty: 'id',
        onClose: jest.fn(),
        open: true,
        resourceListStore: observable({data: [], loading: false}),
        title: 'Test',
    },
    (Base, override) => class extends Base {
        handleEditLineAdd = override;
    }, click('sulu_admin.add')],
    ['DeleteDependantResourcesDialog', DeleteDependantResourcesDialog, {
        dependantResourcesData: {dependantResourceBatches: [], dependantResourcesCount: 0, detail: '', title: ''},
    },
    (Base, override) => class extends Base {
        get title() {
            return override();
        }
    }, noop],
    ['DeleteReferencedResourceDialog', DeleteReferencedResourceDialog, {
        confirmLoading: false,
        onCancel: jest.fn(),
        onConfirm: jest.fn(),
        referencingResourcesData: {referencingResources: [], referencingResourcesCount: 0, resource: {}},
    },
    (Base, override) => class extends Base {
        handleConfirm = override;
    }, click('sulu_admin.delete')],
])('A subclass of %s should be able to override a member', async(name, Base, props, createCustom, act) => {
    const override = jest.fn();
    const Custom = createCustom(Base, override);
    render(<Custom {...props} />);
    await act();

    await waitFor(() => expect(override).toHaveBeenCalled());
});
