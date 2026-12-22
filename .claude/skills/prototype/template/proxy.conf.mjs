// The drawings of the backs and the tables, from the server's own files. The rest of the server is invented, in the browser.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';

const LOBBY = new URL('../guessimate-lobby/application/src/main/', import.meta.url);
const code = name => readFile(new URL(`java/app/dodb/guessimate/lobby/drivenadapter/${name}.java`, LOBBY), 'utf8');
const resource = name => readFile(new URL(`resources/${name}`, LOBBY), 'utf8');

const LISTS = {
  '/api/card-backs': async () => [...(await code('cardback/ClasspathCardBackRepository')).matchAll(/new \w+TO\("([^"]+)", "([^"]+)"/g)].map(([, id, name]) => ({id, name})),
  '/api/tabletops': async () => {
    const [, ids] = (await code('tabletop/ClasspathTabletopRepository')).match(/IDS = List\.of\(([^)]*)\)/);
    return Promise.all(ids.match(/[\w-]+/g).map(tabletop));
  },
};

/** The same as ClasspathTabletopRepository makes of its folder. */
async function tabletop(id) {
  const {name, placematText, animations} = JSON.parse(await resource(`tabletops/${id}/tabletop.json`));
  const address = drawing => resource(`tabletops/${id}/${drawing}.svg`).then(() => `/tabletops/${id}/${drawing}.svg`, () => null);
  const drawing = async part => {
    const [light, dark] = await Promise.all([address(`${part}-light`), address(`${part}-dark`)]);
    return dark && {light, dark};
  };
  const [surface, placemat, overlay] = await Promise.all(['surface', 'placemat', 'overlay'].map(drawing));
  const outline = placemat && (await resource(`tabletops/${id}/placemat-dark.svg`)).match(/<path id="outline" d="([^"]+)"/)[1];
  return {id, name, surface, placemat: placemat && {...placemat, outline, text: placematText ?? null}, overlay, animations};
}

const answer = async url => LISTS[url]
  ? ['application/json', JSON.stringify(await LISTS[url]())]
  : ['image/svg+xml', await resource(url.replace('/api/', ''))];

const drawings = createServer((request, response) => answer(request.url.split('?')[0]).then(
  ([type, body]) => response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'max-age=60'}).end(body),
  () => response.writeHead(404).end()
));
await new Promise(ready => drawings.listen(0, '127.0.0.1', ready));

export default {'/api': {target: `http://127.0.0.1:${drawings.address().port}`}};
