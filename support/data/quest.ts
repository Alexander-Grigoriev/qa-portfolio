import { randomUUID } from 'node:crypto';
import { supabaseUrl } from '../safety';

type Row = Record<string, unknown>;

export type TestQuest = { id: string; slug: string; priceEur: number; secretText: string };

/** Talks to the local test database with full access. */
async function database(path: string, insert?: Row): Promise<Row[]> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Set SUPABASE_SERVICE_ROLE_KEY to the key of the LOCAL database.');

  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: insert ? 'POST' : 'GET',
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
    },
    body: insert && JSON.stringify(insert),
  });
  // Stop here: an unnoticed database error would look like "no rows found".
  if (!response.ok) throw new Error(`Database ${path}: ${response.status} ${await response.text()}`);
  return (await response.json()) as Row[];
}

/** Rows where one column has exactly this value. */
export function findRows(table: string, column: string, value: string): Promise<Row[]> {
  return database(`${table}?${column}=eq.${encodeURIComponent(value)}`);
}

/** Creates a new published quest with one step that only a paying customer may read. */
export async function createQuest(): Promise<TestQuest> {
  const unique = randomUUID();
  const quest = { slug: `test-quest-${unique}`, priceEur: 9.99, secretText: `Secret story ${unique}` };

  const [city] = await database('cities', {
    slug: `test-city-${unique}`,
    country_code: 'XX',
    default_locale: 'en',
    is_published: true,
  });
  const [row] = await database('quests', {
    city_id: city.id,
    slug: quest.slug,
    price_eur: quest.priceEur,
    is_published: true,
  });
  await database('quest_translations', { quest_id: row.id, locale: 'en', title: `Test quest ${unique}` });
  const [step] = await database('quest_steps', {
    quest_id: row.id,
    order_index: 0,
    step_type: 'tap_to_continue',
  });
  await database('quest_step_translations', {
    step_id: step.id,
    locale: 'en',
    title: 'Test step',
    story: quest.secretText,
  });
  return { id: String(row.id), ...quest };
}
