import { createApp } from './app.js';
import { createAppDeps } from './composition.js';
import { loadApiEnv } from './loadApiEnv.js';

const env = loadApiEnv();
const port = Number(process.env.PORT) || 3000;

const deps = await createAppDeps({
  useInProcessExcelBuild: process.env.EXCEL_IN_PROCESS === '1',
});
const app = createApp(deps);

const analyticsMode = process.env.ANALYTICS_MONGO_URI ? 'mongo-ro' : 'memory';
const slicesMode = process.env.SLICES_MONGO_URI ? 'mongo-rw' : 'memory';
const authMode = process.env.AUTH_USERS?.trim()
  ? 'memory'
  : process.env.ANALYTICS_MONGO_URI
    ? 'wh-users'
    : 'memory';

app.listen(port, () => {
  console.log(`balloons api listening on http://localhost:${port}`);
  console.log(
    `persist: analytics=${analyticsMode} slices=${slicesMode} auth=${authMode}` +
      (env.loaded ? ' (loaded apps/api/.env)' : ' (no apps/api/.env)'),
  );
});
