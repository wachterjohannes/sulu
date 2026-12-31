/* eslint-disable import/no-nodejs-modules */
const {execFileSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {setImmediate} = require('timers');
const MinimizerPlugin = require('minimizer-webpack-plugin');
const webpack = require('webpack');
const PrivateNamesPlugin = require('../../webpack-private-names-plugin.js');

// webpack needs it, jsdom does not have it
window.setImmediate = setImmediate;

let directory;

beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'private-names-'));
});

afterEach(() => {
    fs.rmSync(directory, {force: true, recursive: true});
});

// every test runs a real build, which takes some seconds if all other tests run at the same time
jest.setTimeout(60000);

const build = (files, terserOptions = {}, minimizerOptions = terserOptions) => {
    for (const file in files) {
        fs.mkdirSync(path.dirname(path.join(directory, file)), {recursive: true});
        fs.writeFileSync(path.join(directory, file), files[file]);
    }

    return new Promise((resolve, reject) => {
        webpack({
            context: directory,
            entry: './index.js',
            mode: 'production',
            optimization: {
                concatenateModules: false,
                minimizer: [new MinimizerPlugin({parallel: false, terserOptions: minimizerOptions})],
            },
            output: {path: path.join(directory, 'dist')},
            plugins: [new PrivateNamesPlugin(terserOptions)],
            target: 'node',
        }, (error, stats) => {
            if (error) {
                return reject(error);
            }

            const dist = path.join(directory, 'dist');
            resolve({
                code: fs.existsSync(dist)
                    ? fs.readdirSync(dist).map((file) => fs.readFileSync(path.join(dist, file), 'utf8'))
                    : [],
                errors: stats.compilation.errors.map(({message}) => message),
                run: () => execFileSync(process.execPath, [path.join(dist, 'main.js')]).toString().trim(),
            });
        });
    });
};

const editor = `
    export class Editor {
        constructor() { this._privateValue = 'value'; this._otherValue = 'other'; }
        _getPrivateValue() { return this._privateValue + this._otherValue; }
    }
`;

test('Use the same names in all chunks when a package is loaded lazily', async() => {
    const {code, errors, run} = await build({
        'index.js': `
            import {Editor} from '@ckeditor/editor';
            import('@ckeditor/table').then(({Table}) => console.log(new Table(new Editor()).read()));
        `,
        'node_modules/@ckeditor/editor/index.js': editor,
        // the first private name in this chunk is another one than in the main chunk
        'node_modules/@ckeditor/table/index.js': `
            export class Table {
                constructor(editor) { this._tableEditor = editor; }
                read() { return this._tableEditor._getPrivateValue() + this._tableEditor._otherValue; }
            }
        `,
    });

    expect(errors).toEqual([]);
    expect(code).toHaveLength(2);
    expect(code.join()).not.toMatch(/_getPrivateValue|_privateValue|_otherValue|_tableEditor/);
    expect(run()).toEqual('valueotherother');
});

test('Keep names which other modules or strings contain and do not use existing names as short names', async() => {
    const {code, errors, run} = await build({
        'index.js': `
            import {Editor} from '@ckeditor/editor';
            import {Store} from 'mobx/store';
            const editor = new Editor();
            editor._e = 'extension';
            console.log(editor['_private' + 'Value'], editor._getPrivateValue(), editor._e);
            console.log(editor.read(), new Store().read());
        `,
        'node_modules/@ckeditor/editor/index.js': editor + `
            Editor.prototype.read = function() {
                this._shortened = 1;

                return this['_other' + 'Value'] + this._shortened;
            };
        `,
        'node_modules/mobx/store.js': `
            export class Store { constructor() { this.values_ = 'values'; } read() { return this.values_; } }
        `,
    });

    expect(errors).toEqual([]);
    expect(code.join()).toMatch(/_getPrivateValue/);
    expect(code.join()).toMatch(/_otherValue/);
    expect(code.join()).not.toMatch(/_shortened|values_/);
    expect(run()).toEqual('value valueother extension\nother1 values');
});

test('Let the build fail if the minimizer does not shorten the names in every file', async() => {
    const {errors} = await build({
        'index.js': `
            import {Editor} from '@ckeditor/editor';
            console.log(new Editor().constructor.name);
        `,
        'node_modules/@ckeditor/editor/index.js': editor,
    }, {}, {compress: false});

    expect(errors).toEqual([expect.stringContaining('main.js still contains names')]);
});
