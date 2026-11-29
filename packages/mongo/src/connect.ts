import { MongoClient, type Db } from 'mongodb';

export type MongoHandles = {
  client: MongoClient;
  db: Db;
  close: () => Promise<void>;
};

export async function connectMongo(uri: string, dbName?: string): Promise<MongoHandles> {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  return {
    client,
    db,
    close: async () => {
      await client.close();
    },
  };
}
