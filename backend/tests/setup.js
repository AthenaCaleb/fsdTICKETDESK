import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Every test file shares one in-memory MongoDB instance for the whole
// process so integration tests hit a real Mongo query engine (including
// index behavior) without requiring a real MongoDB install in CI.
let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
