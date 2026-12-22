// The drawings of the backs and the tables, from the server's own files. The rest of the server is invented, in the browser.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';

const LOBBY = new URL('../guessimate-lobby/application/src/main/', import.meta.url);
const LISTS = {
  '/api/card-backs': 'java/app/dodb/guessimate/lobby/drivenadapter/cardback/ClasspathCardBackRepository.java',
  '/api/tabletops': 'java/app/dodb/guessimate/lobby/drivenadapter/tabletop/ClasspathTabletopRepository.java',
};

const answer = async url => {
  if (LISTS[url]) {
    const code = await readFile(new URL(LISTS[url], LOBBY), 'utf8');
    const list = [...code.matchAll(/new \w+TO\("([^"]+)", "([^"]+)"(?:, (true|false))?/g)].map(([, id, name, alwaysDark]) => ({id, name, alwaysDark: alwaysDark === 'true'}));
    return ['application/json', JSON.stringify(list)];
  }
  // /api/tabletops/oak/dark.svg is tabletops/oak-dark.svg
  const [folder, ...name] = url.replace('/api/', '').split('/');
  return ['image/svg+xml', await readFile(new URL(`resources/${folder}/${name.join('-')}`, LOBBY))];
};

const drawings = createServer((request, response) => answer(request.url.split('?')[0]).then(
  ([type, body]) => response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'max-age=60'}).end(body),
  () => response.writeHead(404).end()
));
await new Promise(ready => drawings.listen(0, '127.0.0.1', ready));

export default {'/api': {target: `http://127.0.0.1:${drawings.address().port}`}};
