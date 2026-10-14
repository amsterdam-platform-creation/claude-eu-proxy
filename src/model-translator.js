// src/model-translator.js — Anthropic API model name → Vertex AI model name
// Claude Code sends names like "claude-sonnet-4-6"; Vertex uses "@" for dated versions.

// Models not yet available on Vertex AI europe-west1.
// To enable a model once it lands on Vertex EU, remove it from this set.
// Note: model availability on Vertex EU is separate from per-project quota — a model
// can be enabled here but still return 429 RESOURCE_EXHAUSTED until quota is granted
// via https://cloud.google.com/vertex-ai/docs/generative-ai/quotas-genai
const DISABLED_MODELS = new Set([
  // (empty as of 2026-05-25 — claude-opus-4-7 confirmed available on europe-west1)
]);

export function isModelDisabled(model) {
  return DISABLED_MODELS.has(model);
}

export function getDisabledModels() {
  return [...DISABLED_MODELS];
}

const MODEL_MAP = {
  // Opus 4.8 → Opus 4.6 (TEMPORARY ALIAS, added 2026-05-29).
  // Opus 4.8 is NOT yet on Vertex AI EU (NOT_FOUND in europe-west1 + global). Alias to 4.6 (the
  // only Opus serving on Vertex EU; 4.7 is quota-blocked) so callers selecting 4.8 are served
  // instead of getting a 404. TODO: switch to 'claude-opus-4-8' when Vertex EU publishes it.
  'claude-opus-4-8': 'claude-opus-4-6',
  // Opus 4.7
  'claude-opus-4-7': 'claude-opus-4-7',
  // Opus 4.6
  'claude-opus-4-6': 'claude-opus-4-6',
  // Sonnet 4.6
  'claude-sonnet-4-6': 'claude-sonnet-4-6',
  // Opus 4.5
  'claude-opus-4-5-20251101': 'claude-opus-4-5@20251101',
  'claude-opus-4-5': 'claude-opus-4-5',
  // Sonnet 4
  'claude-sonnet-4-20250514': 'claude-sonnet-4@20250514',
  'claude-sonnet-4': 'claude-sonnet-4',
  // Haiku 4.5
  'claude-haiku-4-5-20251001': 'claude-haiku-4-5@20251001',
  'claude-haiku-4-5': 'claude-haiku-4-5',
  // Haiku 3.5 (legacy)
  'claude-3-5-haiku-20241022': 'claude-3-5-haiku@20241022',
  'claude-3-5-haiku': 'claude-3-5-haiku',
};

export function translateModel(model) {
  if (MODEL_MAP[model]) return MODEL_MAP[model];
  // Dynamic: replace trailing -YYYYMMDD with @YYYYMMDD for any model
  const datePattern = /-(\d{8})$/;
  if (datePattern.test(model)) return model.replace(datePattern, '@$1');
  return model;
}

// Per-model Vertex region overrides.
//
// HARD RULE: EU-only inference. The `global` endpoint is FORBIDDEN — it can
// route to US regions and violates Woolsocks data-residency policy. Even with
// proxy-side PII redaction, we keep inference in EU as defense in depth.
//
// If a model has 0 default quota in `europe-west1`, the correct fix is to
// request quota on an EU single region (europe-west1 / europe-west4 / etc.),
// NOT to fall back to `global`.
//
// Currently empty — Opus 4.7 needs an EU quota grant before it works. Until
// then, callers will get a clean 429 from Vertex (EU region) explaining that
// quota must be increased.
const REGION_OVERRIDES = {
  // No model overrides at present.
};

export function getRegionForModel(model, defaultRegion) {
  // Match by translated name OR raw name — translateModel returns same string for opus-4-7.
  const translated = translateModel(model);
  return REGION_OVERRIDES[model] || REGION_OVERRIDES[translated] || defaultRegion;
}
