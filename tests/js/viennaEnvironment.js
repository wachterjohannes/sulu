/* eslint-disable no-undef */
const {TestEnvironment} = require('jest-environment-jsdom');

/**
 * Runs the tests of a file in the time zone Europe/Vienna, use it with the "@jest-environment" docblock.
 */
module.exports = class ViennaEnvironment extends TestEnvironment {
    async setup() {
        this.originalTimeZone = process.env.TZ;
        process.env.TZ = 'Europe/Vienna';
        await super.setup();
    }

    async teardown() {
        await super.teardown();
        if (this.originalTimeZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = this.originalTimeZone;
        }
    }
};
