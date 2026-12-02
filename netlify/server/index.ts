import type { Config } from '@netlify/server';
import { onShutdown } from '@netlify/server';
import { createAppServer } from '../../server/index.js';

const { server, wss } = createAppServer('/tmp/philosophy-lab-rooms.json');

onShutdown(async ({ drained }) => {
  for (const client of wss.clients) {
    client.close(1012, 'Server restarting');
  }
  await drained;
});

export const config: Config = {
  path: ['/api/*', '/ws'],
};

export default server;
