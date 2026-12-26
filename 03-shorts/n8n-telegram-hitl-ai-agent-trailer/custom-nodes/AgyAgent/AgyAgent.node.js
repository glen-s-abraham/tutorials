'use strict';

class AgyAgent {
  constructor() {
    this.description = {
      displayName: 'Antigravity (AGY) Agent',
      name: 'agyAgent',
      group: ['transform'],
      version: 1,
      subtitle: '={{$parameter["modelPreset"] + " / " + $parameter["effort"]}}',
      description: 'Invoke a local CLI AI agent over the hardened Docker-to-host bridge',
      defaults: { name: 'AGY Agent' },
      inputs: ['main'],
      outputs: ['main'],
      usableAsTool: true,
      credentials: [{ name: 'agyBridgeApi', required: true }],
      properties: [
        {
          displayName: 'Prompt',
          name: 'prompt',
          type: 'string',
          typeOptions: { rows: 4 },
          default: '',
          required: true,
        },
        {
          displayName: 'Model Preset',
          name: 'modelPreset',
          type: 'options',
          default: 'balanced',
          options: [
            { name: 'Fast', value: 'fast' },
            { name: 'Balanced', value: 'balanced' },
            { name: 'Deep', value: 'deep' },
          ],
        },
        {
          displayName: 'Reasoning Effort',
          name: 'effort',
          type: 'options',
          default: 'medium',
          options: [
            { name: 'Low', value: 'low' },
            { name: 'Medium', value: 'medium' },
            { name: 'High', value: 'high' },
          ],
        },
        {
          displayName: 'Resume Conversation ID',
          name: 'resumeConversationId',
          type: 'string',
          default: '',
          description: 'Optional conversationId to continue an existing revision loop',
        },
      ],
    };
  }

  async execute() {
    const items = this.getInputData();
    const creds = await this.getCredentials('agyBridgeApi');
    const baseUrl = String(creds.baseUrl || 'http://host.docker.internal:8787').replace(/\/$/, '');
    const results = [];

    for (let i = 0; i < items.length; i += 1) {
      const body = {
        prompt: this.getNodeParameter('prompt', i),
        modelPreset: this.getNodeParameter('modelPreset', i),
        effort: this.getNodeParameter('effort', i),
        resumeConversationId: this.getNodeParameter('resumeConversationId', i) || undefined,
      };
      const response = await this.helpers.httpRequest({
        method: 'POST',
        url: `${baseUrl}/run`,
        headers: { Authorization: `Bearer ${creds.bearerToken}` },
        body,
        json: true,
        timeout: 1200000,
      });
      results.push({ json: response.data || response });
    }
    return [results];
  }
}

module.exports = { AgyAgent };
