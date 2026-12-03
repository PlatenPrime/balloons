import { MongoClient, type Db, type ReadPreferenceLike } from 'mongodb';

export type ConnectMongoOptions = {
  dbName?: string;
  readPreference?: ReadPreferenceLike;
  serverSelectionTimeoutMS?: number;
};

export type MongoHandles = {
  client: MongoClient;
  db: Db;
  close: () => Promise<void>;
};

export async function connectMongo(
  uri: string,
  dbNameOrOptions?: string | ConnectMongoOptions,
): Promise<MongoHandles> {
  const options: ConnectMongoOptions =
    typeof dbNameOrOptions === 'string' ? { dbName: dbNameOrOptions } : (dbNameOrOptions ?? {});

  const client = new MongoClient(uri, {
    ...(options.readPreference !== undefined ? { readPreference: options.readPreference } : {}),
    ...(options.serverSelectionTimeoutMS !== undefined
      ? { serverSelectionTimeoutMS: options.serverSelectionTimeoutMS }
      : {}),
  });
  await client.connect();
  const db = client.db(options.dbName);
  return {
    client,
    db,
    close: async () => {
      await client.close();
    },
  };
}
