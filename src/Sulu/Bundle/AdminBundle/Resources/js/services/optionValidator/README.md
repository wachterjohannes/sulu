The functions of the `optionValidator` check the options which are configured for a field or a view. They throw an error
naming the option if its value does not have the expected type.

```javascript static
const maxLength = getOption(options, 'max_length', 'number'); // undefined if the option is missing
const resourceKey = getRequiredOption(options, 'resource_key', 'string'); // throws if the option is missing
```
