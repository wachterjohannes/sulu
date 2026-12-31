The `assertSet` function throws an error if a value which has to exist is missing or empty. It avoids that the code after
it sends a request or changes a store with incomplete data.

```javascript static
assertSet(resourceKey, '"resourceKey"');
```
