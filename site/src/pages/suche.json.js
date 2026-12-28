import { suchEintraege } from '../lib/daten.mjs';
export const GET = async () => new Response(JSON.stringify(await suchEintraege()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
