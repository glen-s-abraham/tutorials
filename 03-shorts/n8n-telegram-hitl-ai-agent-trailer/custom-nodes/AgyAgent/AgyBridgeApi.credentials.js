'use strict';

class AgyBridgeApi {
  constructor() {
    this.name = 'agyBridgeApi';
    this.displayName = 'AGY Local Bridge API';
    this.properties = [
      {
        displayName: 'Bridge Base URL',
        name: 'baseUrl',
        type: 'string',
        default: 'http://host.docker.internal:8787',
        required: true,
        description: 'Docker-to-host HTTP bridge endpoint (never expose publicly)',
      },
      {
        displayName: 'Bearer Token',
        name: 'bearerToken',
        type: 'string',
        typeOptions: { password: true },
        default: '',
        required: true,
        description: 'Shared 32-byte secret checked with crypto.timingSafeEqual',
      },
    ];
  }
}

module.exports = { AgyBridgeApi };
