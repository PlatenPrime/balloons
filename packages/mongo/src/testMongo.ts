import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectMongo, type MongoHandles } from './connect.js';

export type TestMongo = MongoHandles & {
  stop: () => Promise<void>;
};

/**
 * Prefer external URI (`TEST_ANALYTICS_MONGO_URI` / `TEST_SLICES_MONGO_URI` / `TEST_MONGO_URI`)
 * so CI can point at a service; otherwise MongoMemoryServer.
 */
export async function startTestMongo(envKey = 'TEST_MONGO_URI'): Promise<TestMongo> {
  const external =
    process.env[envKey] ??
    process.env.TEST_ANALYTICS_MONGO_URI ??
    process.env.TEST_SLICES_MONGO_URI;
  if (external) {
    const handles = await connectMongo(external);
    return {
      ...handles,
      stop: async () => {
        await handles.close();
      },
    };
  }

  const server = await MongoMemoryServer.create();
  const handles = await connectMongo(server.getUri());
  return {
    ...handles,
    stop: async () => {
      await handles.close();
      await server.stop();
    },
  };
}
