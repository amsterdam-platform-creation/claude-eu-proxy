// src/vertex.js - Vertex AI client wrapper with per-region client cache.
//
// Most models route via `europe-west1` (default). A few (e.g. Opus 4.7) require
// `global` because they aren't provisioned with single-region EU quota.
// See model-translator.js#getRegionForModel for the mapping.
import { AnthropicVertex } from '@anthropic-ai/vertex-sdk';

const clients = new Map();

export function getDefaultRegion() {
  return process.env.VERTEX_REGION || 'europe-west1';
}

export function getClient(region) {
  const effectiveRegion = region || getDefaultRegion();
  if (!clients.has(effectiveRegion)) {
    clients.set(effectiveRegion, new AnthropicVertex({
      region: effectiveRegion,
      projectId: process.env.GCP_PROJECT_ID || 'woolsocks-marketing-ai',
    }));
  }
  return clients.get(effectiveRegion);
}

export async function sendMessage(params, region) {
  return getClient(region).messages.create(params);
}

export function streamMessage(params, region) {
  return getClient(region).messages.stream(params);
}
