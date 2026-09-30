import test from 'node:test';
import assert from 'node:assert/strict';
import { importProfile, validateImport, moveProfileToBin, restoreProfileFromBin, resetProfileData, saveProfileState, exportProfile, loadEvents, saveEvents, MAX_IMPORT_BYTES } from '../src/storage.js';

const profile = { id: 'default', name: 'Default', createdAt: 1 };
const backup = () => ({
  _export: 'mindsetstack-profile', version: 1, profile,
  habits: ['Legacy habit', { name: 'Avoid habit', avoid: true }],
  completions: { '2026-01': { 0: { 1: 'done' }, 1: { 2: 'missed' } } },
  tasks: { '2026-01': [{ id: 0, num: 28, slot: 1, task: '<script>text only</script>', category: 'Work', priority: 'High', time: '60 min', status: 'Done', notes: '' }] },
  reviews: { '2026-01': { 0: { wins: 'A good week' } } },
});

function storage(entries = [], failKey = null) {
  const map = new Map(entries);
  let fail = true;
  globalThis.localStorage = {
    getItem: key => map.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey && fail) { fail = false; throw new Error('QuotaExceededError'); }
      map.set(key, value);
    },
    removeItem: key => map.delete(key),
  };
  return map;
}

test('valid imports preserve legacy habits, journal text and literal HTML', () => {
  const map = storage();
  const data = backup();
  const { newProf } = importProfile(JSON.stringify(data), [profile]);
  assert.deepEqual(JSON.parse(map.get(`ms-p-${newProf.id}-habits`)), data.habits);
  assert.deepEqual(JSON.parse(map.get(`ms-p-${newProf.id}-tasks`)), data.tasks);
});

test('malformed imports are rejected before any writes', () => {
  const cases = [null, { ...backup(), version: 2 }, { ...backup(), habits: {} }, { ...backup(), reviews: [] }];
  const invalidDay = backup(); invalidDay.tasks['2026-01'][0].num = 31; cases.push(invalidDay);
  const duplicate = backup(); duplicate.tasks['2026-01'].push({ ...duplicate.tasks['2026-01'][0] }); cases.push(duplicate);
  const invalidText = backup(); invalidText.tasks['2026-01'][0].task = {}; cases.push(invalidText);
  const invalidCompletion = backup(); invalidCompletion.completions['2026-01'][0][29] = 'done'; cases.push(invalidCompletion);
  for (const data of cases) {
    const map = storage();
    assert.throws(() => importProfile(JSON.stringify(data), [profile]));
    assert.equal(map.size, 0);
  }
  assert.throws(() => validateImport('{"__proto__": {}}'));
  assert.throws(() => validateImport(' '.repeat(MAX_IMPORT_BYTES + 1)));
});

test('failed profile registration rolls back import data', () => {
  const map = storage([['ms-profiles', JSON.stringify([profile])]], 'ms-profiles');
  const before = [...map];
  assert.throws(() => importProfile(JSON.stringify(backup()), [profile]));
  assert.deepEqual([...map], before);
});

test('bin save failure never deletes original data', () => {
  const map = storage([['ms-habits', '["Keep me"]']], 'ms-profile-bin');
  assert.throws(() => moveProfileToBin('default', 'Default', [{ id: 'other', name: 'Other' }]));
  assert.equal(map.get('ms-habits'), '["Keep me"]');
  assert.equal(map.has('ms-profile-bin'), false);
});

test('failed profile-list update rolls back the bin and keeps source data', () => {
  const map = storage([['ms-habits', '["Keep me"]'], ['ms-profiles', JSON.stringify([profile])]], 'ms-profiles');
  const before = [...map];
  assert.throws(() => moveProfileToBin('default', 'Default', []));
  assert.deepEqual([...map], before);
});

test('failed restore retains bin entry and removes partial new profile', () => {
  const item = { ...backup(), id: 'deleted', name: 'Deleted', deletedAt: 1 };
  const map = storage([['ms-profile-bin', JSON.stringify([item])], ['ms-profiles', JSON.stringify([profile])]], 'ms-profile-bin');
  const before = [...map];
  assert.throws(() => restoreProfileFromBin(item, [profile]));
  assert.deepEqual([...map], before);
});

test('failed reset and edit preserve previously saved fields', () => {
  for (const action of [() => resetProfileData('default'), () => saveProfileState('default', [], {}, {})]) {
    const map = storage([['ms-habits', '["Keep me"]'], ['ms-completions', '{"old":true}']], 'ms-completions');
    const before = [...map];
    assert.throws(action);
    assert.deepEqual([...map], before);
  }
});

test('delete and restore preserve all profile data and remove the bin entry only on success', () => {
  const data = backup();
  const map = storage(['habits', 'completions', 'tasks', 'reviews'].map(field => [`ms-${field}`, JSON.stringify(data[field])]));
  moveProfileToBin('default', 'Default', []);
  assert.equal(map.has('ms-habits'), false);
  const item = JSON.parse(map.get('ms-profile-bin'))[0];
  const { newProf } = restoreProfileFromBin(item, []);
  for (const field of ['habits', 'completions', 'tasks', 'reviews']) assert.deepEqual(JSON.parse(map.get(`ms-p-${newProf.id}-${field}`)), data[field]);
  assert.deepEqual(JSON.parse(map.get('ms-profile-bin')), []);
});

test('emergency export includes unsaved in-memory data without writing to storage', async () => {
  storage([['ms-habits', '["Old saved habit"]']], 'ms-habits');
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL;
  const originalDocument = globalThis.document;
  let exported;
  URL.createObjectURL = blob => { exported = blob; return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  globalThis.document = { createElement: () => ({ click() {} }) };
  try {
    exportProfile('default', 'Default', { habits: ['Unsaved edit'], completions: {}, tasks: {} });
    assert.deepEqual(JSON.parse(await exported.text()).habits, ['Unsaved edit']);
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    globalThis.document = originalDocument;
  }
});

test('calendar events survive import, recycle bin and restore, and reset cancels them', () => {
  storage();
  const data = { ...backup(), events: [{ id: 'event-1', title: 'Meeting', date: '2026-12-01', time: '10:00', message: 'Bring notes', reminderMinutes: 15, notifiedAt: null }] };
  const { newProf } = importProfile(JSON.stringify(data), [profile]);
  assert.deepEqual(loadEvents(newProf.id), data.events);
  moveProfileToBin(newProf.id, newProf.name, [profile]);
  assert.deepEqual(loadEvents(newProf.id), []);
  const item = JSON.parse(localStorage.getItem('ms-profile-bin'))[0];
  const restored = restoreProfileFromBin(item, [profile]).newProf;
  assert.deepEqual(loadEvents(restored.id), data.events);
  resetProfileData(restored.id);
  assert.deepEqual(loadEvents(restored.id), []);
});

test('old backups without events remain valid, and invalid event imports write nothing', () => {
  const map = storage();
  assert.doesNotThrow(() => validateImport(JSON.stringify(backup())));
  assert.throws(() => importProfile(JSON.stringify({ ...backup(), events: [{ title: 'Bad date' }] }), [profile]));
  assert.equal(map.size, 0);
});

test('a failed calendar save preserves the existing schedule', () => {
  storage([['ms-events', '[]']], 'ms-events');
  assert.throws(() => saveEvents('default', [{ id: 'e', title: 'Meeting', date: '2026-12-01', time: '10:00', message: '', reminderMinutes: 0, notifiedAt: null }]));
  assert.deepEqual(loadEvents('default'), []);
});
