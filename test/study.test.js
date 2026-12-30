import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ExamLibrary } from '../src/server/exams.js';
import { ProgressStore } from '../src/server/progress.js';
import { StudyService } from '../src/server/study.js';
import { validateQuestion, validateMeta } from '../src/core/validate.js';
import { examDateAt } from '../src/core/scheduler.js';

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'swquiz-'));
  const exam = path.join(root, 'exams', 'demo');
  fs.mkdirSync(path.join(exam, 'questions'), { recursive: true });
  fs.writeFileSync(path.join(exam, 'meta.json'), JSON.stringify({ exam: 'Demo', topic: 'Thema', date: '2099-01-01' }));
  const qs = Array.from({ length: 3 }, (_, i) => ({
    id: `q${i}`, type: 'single', question: `Frage ${i}`, options: [{ text: 'a', correct: true }, { text: 'b' }],
  }));
  fs.writeFileSync(path.join(exam, 'questions', '01.json'), JSON.stringify({ chapter: 'K1', questions: qs }));
  const library = new ExamLibrary(path.join(root, 'exams'));
  const mk = (device) => new StudyService({ library, progress: new ProgressStore({ dataDir: path.join(root, 'progress'), device }) });
  return { root, mk };
}

test('queue serves new cards, then learning cards, and syncs across devices', () => {
  const { mk } = setup();
  const a = mk('mac');
  let next = a.next({});
  assert.equal(next.done, false);
  assert.equal(next.counts.new, 3);
  const first = next.card.cardId;
  a.progress.addReview({ card: first, rating: 3 });
  next = a.next({});
  assert.notEqual(next.card.cardId, first);
  assert.equal(next.counts.new, 2);
  assert.equal(next.counts.learning, 1);

  // second device sees the same progress via the shared folder
  const b = mk('iphone');
  const dash = b.dashboard();
  assert.equal(dash.exams[0].counts.learning, 1);
  b.progress.addReview({ card: next.card.cardId, rating: 4 });
  assert.equal(a.dashboard().exams[0].counts.young, 1);
  assert.ok(fs.existsSync(path.join(a.progress.dataDir, 'reviews-mac.jsonl')));
  assert.ok(fs.existsSync(path.join(a.progress.dataDir, 'reviews-iphone.jsonl')));
});

test('undo removes the last own review', () => {
  const { mk } = setup();
  const a = mk('mac');
  a.progress.addReview({ card: 'demo/q0', rating: 4 });
  assert.equal(a.dashboard().exams[0].counts.new, 2);
  a.progress.undoLast();
  assert.equal(a.dashboard().exams[0].counts.new, 3);
});

test('validation reports readable errors', () => {
  assert.deepEqual(validateQuestion({ id: 'x', type: 'single', question: 'q', options: [{ text: 'a', correct: true }, { text: 'b' }] }, 'f'), []);
  assert.match(validateQuestion({ id: 'x', type: 'single', question: 'q', options: [{ text: 'a' }, { text: 'b' }] }, 'f')[0], /genau 1/);
  assert.match(validateQuestion({ id: 'x', type: 'image', question: 'q', image: 'a.jpg', labels: [{ n: 1, x: 120, y: 5, answer: 'z' }] }, 'f')[0], /0–100/);
  assert.match(validateQuestion({ id: 'x', type: 'nope' }, 'f')[0], /type/);
});

test('marks show a pin on non-image questions and are validated', () => {
  const base = { id: 'x', type: 'single', question: 'q', image: 'a.jpg', options: [{ text: 'a', correct: true }, { text: 'b' }] };
  assert.deepEqual(validateQuestion({ ...base, marks: [{ n: 1, x: 10, y: 20, ax: 30, ay: 40 }] }, 'f'), []);
  assert.match(validateQuestion({ ...base, marks: [{ n: 1, x: 10 }] }, 'f')[0], /marks\[0\]\.y/);
  assert.match(validateQuestion({ ...base, image: undefined, marks: [{ n: 1, x: 10, y: 20 }] }, 'f')[0], /image/);
});

test('formerIds keeps progress of renamed or merged folders', () => {
  const { root, mk } = setup();
  const metaFile = path.join(root, 'exams', 'demo', 'meta.json');
  fs.writeFileSync(metaFile, JSON.stringify({ exam: 'Demo', topic: 'Thema', date: '2099-01-01', formerIds: ['alt'] }));
  const a = mk('mac');
  a.progress.addReview({ card: 'alt/q0', rating: 4 });
  const c = a.dashboard().exams[0].counts;
  assert.equal(c.new, 2);
  assert.equal(c.young, 1);
});

test('open cards come in shuffled order, not chapter by chapter, and stay stable within a day', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'swquiz-'));
  const exam = path.join(root, 'exams', 'demo');
  fs.mkdirSync(path.join(exam, 'questions'), { recursive: true });
  fs.writeFileSync(path.join(exam, 'meta.json'), JSON.stringify({ exam: 'Demo', topic: 'Thema', date: '2099-01-01' }));
  for (const ch of [1, 2, 3, 4]) {
    const qs = Array.from({ length: 10 }, (_, i) => ({
      id: `k${ch}-q${i}`, type: 'single', question: `Frage ${i}`, options: [{ text: 'a', correct: true }, { text: 'b' }],
    }));
    fs.writeFileSync(path.join(exam, 'questions', `0${ch}.json`), JSON.stringify({ chapter: `K${ch}`, questions: qs }));
  }
  const library = new ExamLibrary(path.join(root, 'exams'));
  const s = new StudyService({ library, progress: new ProgressStore({ dataDir: path.join(root, 'progress'), device: 'mac' }) });
  const now = Date.now();
  const order = [];
  let exclude = null;
  for (let i = 0; i < 10; i++) {
    const n = s.next({ now, exclude });
    assert.equal(s.next({ now, exclude }).card.cardId, n.card.cardId, 'same card on reload');
    order.push(n.card.cardId);
    s.progress.addReview({ card: n.card.cardId, rating: 4, now });
    exclude = n.card.cardId;
  }
  assert.equal(new Set(order).size, 10);
  const chapters = new Set(order.map((id) => id.split('/')[1].split('-')[0]));
  assert.ok(chapters.size > 1, `expected cards from several chapters, got ${order.join(', ')}`);
});

test('hidden exams disappear but their answers still count in the history', () => {
  const { root, mk } = setup();
  const a = mk('mac');
  a.progress.addReview({ card: 'demo/q0', rating: 4 });
  const meta = path.join(root, 'exams', 'demo', 'meta.json');
  const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
  fs.writeFileSync(meta, JSON.stringify({ ...m, hidden: true }));
  const b = new StudyService({ library: new ExamLibrary(path.join(root, 'exams')), progress: a.progress });
  const d = b.dashboard();
  assert.equal(d.exams.length, 0);
  assert.equal(d.totals.openToday, 0);
  assert.equal(d.totals.reviewsToday, 1);
  assert.equal(d.streak, 1);
  assert.ok(b.next({}).error);
});

test('formerDates: answers before the old exam day keep their intervals', () => {
  const day = (iso) => new Date(`${iso}T12:00:00`).getTime();
  const exam = { date: '2027-02-08', formerDates: ['2026-12-14'] };
  assert.equal(examDateAt(day('2026-12-01'), exam), '2026-12-14');
  assert.equal(examDateAt(day('2026-12-14'), exam), '2026-12-14');
  assert.equal(examDateAt(day('2026-12-15'), exam), '2027-02-08');
  assert.equal(examDateAt(day('2026-12-01'), { date: null }), null);
  assert.deepEqual(validateMeta({ exam: 'SAP', topic: 'M', date: null }), []);
  assert.match(validateMeta({ exam: 'SAP', topic: 'M' })[0], /date/);
  assert.match(validateMeta({ exam: 'SAP', topic: 'M', date: null, formerDates: '2026-12-14' })[0], /formerDates/);
});
