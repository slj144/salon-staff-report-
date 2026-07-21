import { AppSettings } from './app-settings.model.js';

export async function getOrCreateSettings() {
  return AppSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
}

export function applyEmailTemplate(template: string, values: { weekStart: string; weekEnding: string; version: number }): string {
  return template
    .replaceAll('{weekStart}', values.weekStart)
    .replaceAll('{weekEnding}', values.weekEnding)
    .replaceAll('{version}', String(values.version));
}

