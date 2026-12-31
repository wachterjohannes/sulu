The `addEntry` and `getEntry` functions contain the code which all registries have in common. Adding the same key twice
and reading an unknown key throws an error.

```javascript static
const entries = {};

addEntry(entries, 'column_list', ColumnListAdapter, 'list adapter');
getEntry(entries, 'column_list', 'list adapter');
```
