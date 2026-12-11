import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';
import { parseRoute } from './route';
import { emptyProgress, loadProgress, saveProgress } from './progress';
import { checkpointCompleted, moduleStatus, nextStudyActivity } from './course-progress';
import { gradePracticeAnswer, studyConcepts } from './study';
import { loadCourse } from '@/test/node-host';

const course: Course = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/courses/wft-basis/course.json'), 'utf8'));
const lessons = course.modules.flatMap(m => m.lessons);
const questions = course.practice ?? [];
const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);

describe('Wft authored content integrity', () => {
  it('only links available roadmap modules to real, reachable lessons', () => {
    unique(course.modules.map(m => m.id));
    unique(lessons.map(l => l.id));
    const available = course.study!.roadmap.filter(m => m.status === 'available');
    expect(available.map(m => m.moduleId).sort()).toEqual(course.modules.map(m => m.id).sort());
    expect(course.study!.roadmap).toHaveLength(course.study!.plannedModules);
    for (const item of course.study!.roadmap.filter(m => m.status === 'planned')) expect(item.moduleId).toBeUndefined();
    for (const m of course.modules) {
      expect(m.lessons.length).toBeGreaterThan(0);
      expect(parseRoute(course, '#' + m.id).kind).toBe('module');
      expect(parseRoute(course, '#' + m.id + '-cp').kind).toBe('checkpoint');
      for (const l of m.lessons) {
        expect(parseRoute(course, '#' + l.id).kind).toBe('lesson');
        expect(l.examples.length).toBeGreaterThan(0);
        expect(l.mistakes.length).toBeGreaterThan(0);
        expect(l.recap.length).toBeGreaterThan(0);
        expect(l.docs.length).toBeGreaterThan(0);
        expect(l.exercises.every(e => e.check === 'manual')).toBe(true);
      }
    }
  });

  it('mounts each lesson practice question once and keeps review questions out of teaching blocks', () => {
    const mountedQuestions: string[] = [];
    const mountedBlocks: string[] = [];
    const html = course.modules.flatMap(m => [m.intro ?? '', ...m.lessons.map(l => l.explain + (l.project ?? ''))]).join('\n');
    for (const [, id] of html.matchAll(/data-k="([^"]+)"/g)) {
      mountedBlocks.push(id);
      const block = course.kit[id];
      expect(block, `missing kit block ${id}`).toBeDefined();
      expect(block.id).toBe(id);
      if (block.type === 'practice') {
        const q = questions.find(q => q.id === block.questionId);
        expect(q, `missing practice question ${String(block.questionId)}`).toBeDefined();
        expect(q!.role).toBe('lesson');
        mountedQuestions.push(q!.id);
      }
    }
    unique(mountedBlocks);
    expect(mountedQuestions.sort()).toEqual(questions.filter(q => q.role === 'lesson').map(q => q.id).sort());
  });

  it('has valid answer keys and traceable questions with distinct later review families', () => {
    unique(questions.map(q => q.id));
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      const lesson = lessons.find(l => l.id === q.lessonId);
      expect(lesson, `question ${q.id} has no lesson`).toBeDefined();
      expect(q.objectiveIds.length).toBeGreaterThan(0);
      expect(q.objectiveIds.every(id => lesson!.objectiveIds?.includes(id))).toBe(true);
      expect(q.sourceIds.length).toBeGreaterThan(0);
      expect(q.explanation.trim().length).toBeGreaterThan(0);
      expect(gradePracticeAnswer(q, q.answer), q.id).toEqual({ valid: true, correct: true });
    }
    for (const lesson of lessons) {
      const own = questions.filter(q => q.lessonId === lesson.id);
      expect(own.some(q => q.role === 'lesson')).toBe(true);
      expect(own.some(q => q.role === 'review')).toBe(true);
    }
    for (const conceptId of new Set(questions.map(q => q.conceptId))) {
      const group = questions.filter(q => q.conceptId === conceptId);
      const lessonFamilies = new Set(group.filter(q => q.role === 'lesson').map(q => q.familyId));
      const reviewFamilies = group.filter(q => q.role === 'review').map(q => q.familyId);
      expect(new Set(reviewFamilies).size).toBeGreaterThanOrEqual(2);
      expect(reviewFamilies.every(id => !lessonFamilies.has(id))).toBe(true);
    }
  });

  it('resolves all source references and gives each checkpoint one unambiguous key per item', () => {
    const references = [...lessons.flatMap(l => l.sourceIds ?? []), ...questions.flatMap(q => q.sourceIds)];
    for (const id of references) {
      const source = course.sources?.[id];
      expect(source, `missing source ${id}`).toBeDefined();
      expect(new URL(source!.url).protocol).toBe('https:');
      expect(Number.isFinite(Date.parse(source!.checkedAt!))).toBe(true);
    }
    const quiz = course.modules.flatMap(m => m.checkpoint!.quiz);
    unique(quiz.map(q => q.id));
    for (const q of quiz) {
      expect(q.type).toBe('mc');
      expect(q.options?.filter(o => o.correct)).toHaveLength(1);
      expect(q.explain?.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Wft integration boundaries', () => {
  it('starts fresh learners at the first lesson and ignores a stale last route', () => {
    const P = emptyProgress();
    const first = course.modules[0].lessons[0];
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'lesson', hash: first.id });
    P.last = 'm99-l99';
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'lesson', hash: first.id });
  });

  it('recommends both checkpoint parts before the next module, without locking later work', () => {
    const P = emptyProgress(), first = course.modules[0], second = course.modules[1];
    for (const lesson of first.lessons) P.lessons[lesson.id] = true;
    P.last = first.lessons.at(-1)!.id;
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'checkpoint', hash: first.id + '-cp' });
    P.quizBest[first.id] = { score: 100, passed: true };
    expect(nextStudyActivity(course, P).kind).toBe('checkpoint');
    P.practical[first.checkpoint!.practical!.id] = true;
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'lesson', hash: second.lessons[0].id });

    // Choosing another module is an explicit choice; recommendation is not a prerequisite gate.
    delete P.quizBest[first.id];
    P.last = second.lessons[1].id;
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'lesson', hash: second.lessons[1].id });
    P.last = first.id + '-cp';
    expect(nextStudyActivity(course, P)).toMatchObject({ kind: 'checkpoint', hash: first.id + '-cp' });
  });

  it('suggests review after all available lessons and checkpoints are complete', () => {
    const P = emptyProgress();
    for (const mod of course.modules) {
      for (const lesson of mod.lessons) P.lessons[lesson.id] = true;
      P.quizBest[mod.id] = { score: 100, passed: true };
      if (mod.checkpoint?.practical) P.practical[mod.checkpoint.practical.id] = true;
    }
    P.last = course.modules.at(-1)!.id + '-cp';
    expect(nextStudyActivity(course, P)).toEqual({ kind: 'review', hash: 'review' });
  });

  it('does not make the new study routes available to the existing SQL course', () => {
    const sql = loadCourse().course;
    for (const route of ['review', 'roadmap', 'sources'] as const) {
      expect(parseRoute(course, '#' + route).kind).toBe(route);
      expect(parseRoute(sql, '#' + route).kind).toBe('home');
    }
  });

  it('does not award checkpoint or module completion for self-assessment alone', () => {
    const m = course.modules[0], P = emptyProgress();
    P.practical[m.checkpoint!.practical!.id] = true;
    expect(checkpointCompleted(course, P, m)).toBe(false);
    expect(moduleStatus(course, P, m)).toBe('in-progress');
    P.quizBest[m.id] = { score: 100, passed: true };
    expect(checkpointCompleted(course, P, m)).toBe(true);
    expect(moduleStatus(course, P, m)).toBe('in-progress');
    for (const l of m.lessons) P.lessons[l.id] = true;
    expect(moduleStatus(course, P, m)).toBe('completed');
    expect(studyConcepts(questions, P.practice, { completedLessonIds: Object.keys(P.lessons) }).every(c => c.status !== 'retained' && c.independentCorrect === 0)).toBe(true);
  });

  it('round-trips practice evidence while preserving progress saved before this release', () => {
    const q = questions[0];
    const attempt = { id: 'a1', questionId: q.id, conceptId: q.conceptId, familyId: q.familyId, at: '2026-12-01T10:00:00Z', correct: true, assisted: false, mode: 'lesson', answer: q.answer };
    let value = JSON.stringify({ lessons: { previous: true }, custom: { keep: true }, practice: { a1: attempt } });
    const storage = { getItem: () => value, setItem: (_key: string, next: string) => { value = next; } };
    const loaded = loadProgress(storage);
    expect(loaded.issue).toBeNull();
    expect(saveProgress(storage, loaded.progress)).toBe(true);
    expect(JSON.parse(value)).toMatchObject({ lessons: { previous: true }, custom: { keep: true }, practice: { a1: attempt } });
    const legacy = loadProgress({ getItem: () => '{"lessons":{"old":true}}', setItem: () => {} });
    expect(legacy.progress.practice).toEqual({});
    expect(legacy.progress.lessons.old).toBe(true);
  });
});
