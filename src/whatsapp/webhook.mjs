import { parseWebhook } from './parser.mjs';

export async function ingestWebhook(payload, { knownAccount, saveMessage, saveStatus, saveContact }) {
  const parsed = parseWebhook(payload);
  const saved = [];
  const duplicates = [];
  const skipped = [];
  async function keep(item) {
    if (item.skip) { skipped.push(item.skip); return; }
    if (!item.account || !await knownAccount(item.account)) { skipped.push('unknown_account'); return; }
    const result = await saveMessage(item);
    if (result === 'duplicate') duplicates.push(item.id);
    else saved.push(item.id);
  }
  for (const item of [...parsed.messages, ...parsed.echoes, ...parsed.history]) await keep(item);
  for (const status of parsed.statuses) {
    if (!status.account || !status.id || !await knownAccount(status.account)) { skipped.push('unknown_status'); continue; }
    await saveStatus?.(status);
  }
  for (const contact of parsed.contacts) {
    if (!contact.account || !await knownAccount(contact.account)) continue;
    await saveContact?.(contact);
  }
  return { saved, duplicates, skipped, accountUpdates: parsed.accountUpdates, unknown: parsed.unknown };
}
