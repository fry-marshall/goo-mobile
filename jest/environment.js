'use strict';

const ExpoEnvironment = require('jest-expo/src/preset/nativeEnvironment');

// Expo replaces fetch and its classes with expo/fetch, which MSW cannot intercept in Jest.
// The Node versions are kept here so src/test/setup.ts can put them back.
const NODE_FETCH_GLOBALS = ['fetch', 'Request', 'Response', 'Headers', 'FormData', 'Blob'];

class Environment extends ExpoEnvironment {
  constructor(config, context) {
    super(config, context);
    this.global.__NODE_FETCH_GLOBALS__ = Object.fromEntries(
      NODE_FETCH_GLOBALS.map((name) => [name, this.global[name]]),
    );
  }
}

module.exports = Environment;
