/* eslint-disable no-undef */

/**
 * The admin itself does not use leaflet anymore. Extensions importing it get the original package, but with the
 * stylesheet and the marker images like before. This file is a CommonJS module like the package.
 */
const leaflet = require('@original/leaflet');
const iconUrl = require('../components/Map/images/marker-icon.png');
const iconRetinaUrl = require('../components/Map/images/marker-icon-2x.png');
const shadowUrl = require('../components/Map/images/marker-shadow.png');
require('leaflet/dist/leaflet.css');

// https://github.com/PaulLeCam/react-leaflet/issues/453
delete leaflet.Icon.Default.prototype._getIconUrl;
leaflet.Icon.Default.mergeOptions({iconUrl, iconRetinaUrl, shadowUrl});

module.exports = leaflet;
