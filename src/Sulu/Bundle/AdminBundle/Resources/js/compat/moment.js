/* eslint-disable flowtype/require-valid-file-annotation */
/* eslint-disable no-undef */

/**
 * The admin itself does not use moment.js anymore. Extensions importing it get the original package, but with the locale
 * of the admin like before. This file is a CommonJS module, because packages like moment-timezone require it.
 */
const moment = require('@original/moment');
const {observeDateLocale} = require('../utils/Date/dateLocale');

observeDateLocale((locale) => moment.locale(locale));

module.exports = moment;
