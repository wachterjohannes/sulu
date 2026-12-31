import * as components from '../components';
import * as containers from '../containers';
import * as stores from '../stores';
import Card from '../components/Card';
import FolderList from '../components/FolderList';
import ProgressBar from '../components/ProgressBar';
import {Radio, RadioGroup} from '../components/Radio';
import SingleItemSelection from '../components/SingleItemSelection';
import Snackbar from '../components/Snackbar';
import TextArea from '../components/TextArea';
import toolbarStorePool from '../containers/Toolbar/stores/toolbarStorePool';
import snackbarStore from '../stores/snackbarStore';

test('Modules that are often used by extensions should be part of the public API', () => {
    expect(components).toEqual(expect.objectContaining({
        Card, FolderList, ProgressBar, Radio, RadioGroup, SingleItemSelection, Snackbar, TextArea,
    }));
    expect(containers.toolbarStorePool).toBe(toolbarStorePool);
    expect(stores.snackbarStore).toBe(snackbarStore);
});
