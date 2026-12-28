import fs from 'node:fs';
import { dateien } from '../lib/daten.mjs';
export const getStaticPaths = () => dateien().map((d) => ({ params: { datei: d.pfad }, props: { voll: d.voll } }));
export const GET = ({ props }) => new Response(fs.readFileSync(props.voll));
