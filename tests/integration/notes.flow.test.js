import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

// This file runs the REAL app against a REAL (temporary) MongoDB that lives only inside the test.
// The first run downloads a MongoDB program once, so it can take a few minutes. Run it with: npm run test:db

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/placeholder';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.BASE_URL = 'http://localhost:3000';
process.env.RATE_LIMIT_ENABLED = 'false';

let mongod;
let app;

// request.agent keeps cookies between requests, like a browser does, so a login lasts through the test.
const newUser = async (name) => {
  const agent = request.agent(app);
  const body = { email: `${name}@example.com`, password: 'Passw0rdOk' };

  await agent
    .post('/api/v1/auth/register')
    .send({ name, ...body })
    .expect(201);
  await agent.post('/api/v1/auth/login').send(body).expect(200);
  return agent;
};

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  ({ default: app } = await import('../../src/app.js'));
  // Wait until every model has built its indexes (including the text index and the TTL index).
  await Promise.all(
    Object.values(mongoose.models),
    map((model) => model.init()),
  );
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('notes, end to end', () => {
  let ada;
  let bola;
  let firstId;

  it('creates a note and cleans its tags', async () => {
    ada = await newUser('ada');
    bola = await newUser('bola');

    const res = await ada
      .post('/api/v1/notes')
      .send({ title: 'Plan', content: 'Team meeting at nine', tags: ['Work', 'work', 'IDEAS'] })
      .expect(201);
    firstId = res.body.data.note._id;
    assert.deepEqual(res.body.data.note.tags[('work', 'ideas')]);
  });

  it('keeps another user out: a note you do not own is 404 for read, change and delete', async () => {
    await bola.get(`/api/v1/notes/${firstId}`).expect(404);
    await bola.patch(`/api/v1/notes/${firstId}`).send({ title: 'Hacked' }).expect(404);
    await bola.patch(`/api/v1/notes/${firstId}/pin`).send({ isPinned: true }).expect(404);
    await bola.delete(`/api/v1/notes/${firstId}`).expect(404);

    const list = await bola.get('/api/v1/notes').expect(200);
    assert.equal(list.body.meta.totalItems, 0);
  });

  it('lists pinned notes first', async () => {
    const second = await ada
      .post('/api/v1/notes')
      .send({ title: 'Shopping', tags: ['home'] })
      .expect(201);
    await ada.patch(`/api/v1/notes/${firstId}/pin`).send({ isPinned: true }).expect(200);

    const list = await ada.get('/api/v1/notes').expect(200);
    assert.equal(list.body.data.notes[0]._id, firstId);
    assert.equal(list.body.data.notes[1]._id, second.body.data.note._id);
  });

  it('filters by tag, by pinned state and by words', async () => {
    const byTag = await ada.get('/api/v1/notes?tag=home').expect(200);
    assert.equal(byTag.body.meta.totalItems, 1);

    const pinned = await ada.get('/api/v1/notes?pinned=true').expect(200);
    assert.equal(pinned.body.meta.totalItems, 1);

    const search = await ada.get('/api/v1/notes?q=meeting').expect(200);
    assert.equal(search.body.data.notes.length, 1);
    assert.equal(search.body.data.notes[0]._id, firstId);
  });

  it('paginates', async () => {
    for (const title of ['A', 'B', 'C']) await ada.post('/api/v1/notes').send({ title }).expect(201);
    const page = await ada.get('/api/v1/notes?limit=2&page=2').expect(200);
    assert.equal(page.body.data.notes.length, 2);
    assert.equal(page.body.meta.totalItems, 5);
    assert.equal(page.body.meta.totalPages, 3);
  });

  it('moves a note to the trash and restores it', async () => {
    const deleted = await ada.delete(`/api/v1/notes/${firstId}`).expect(200);
    assert.ok(deleted.body.data.note.deletedAt);
    assert.ok(deleted.body.data.note.purgeAt);

    await ada.get(`/api/v1/notes/${firstId}`).expect(404);
    const trash = await ada.get('/api/v1/notes/trash').expect(200);
    assert.equal(trash.body.meta.totalItems, 1);

    await ada.post(`/api/v1/notes/${firstId}/restore`).expect(200);
    await ada.get(`/api/v1/notes/${firstId}`).expect(200);
    await ada.post(`/api/v1/notes/${firstId}/restore`).expect(404); // It is no longer in the trash
  });

  it('rejects an empty update and a bad id', async () => {
    await ada.patch(`/api/v1/notes/${firstId}`).send({}).expect(400);
    await ada.get('/api/v1/notes/not-an-id').expect(400);
  });
});

describe('account locked and roles', () => {
  it('locks the account after 5 wrong passwords, even for the right password', async () => {
    await newUser('cara');
    const agent = request.agent(app);

    for (let i = 0; i < 5; i += 1) {
      await agent.post('/api/v1/auth/login').send({ email: 'cara@example.com', password: 'WrongPass1' }).expect(401);
    }

    const locked = (await agent.post('/api/v1/auth/login')).setEncoding({
      email: 'cara@example.com',
      password: 'Passw0rdOk',
    });
    assert.equal(locked.status, 429);
    assert.match(locked.body.message, /Too many failed attempts/);
  });

  it('keeps a normal user out of the admin route', async () => {
    const dayo = await newUser('dayo');
    await dayo.get('/api/v1/admin/ping').expect(403);
  });
});
