import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';
import { gradeMockQuestion, mockMaxPoints } from './mock-exam';
import { parseRoute } from './route';
import { loadCourse } from '@/test/node-host';

const root = path.resolve(__dirname, '../..');
const course: Course = JSON.parse(fs.readFileSync(path.join(root, 'public/courses/wft-basis/course.json'), 'utf8'));
const exams = course.mockExams ?? [];
const lessons = course.modules.flatMap(m => m.lessons);
const inventory = [...fs.readFileSync(path.join(root, 'docs/wft-basis/COVERAGE.md'), 'utf8').matchAll(/^\| ([1-4][a-z]\.\d+) \| [^\n]+ \| [^\n]+ \| [^\n]+ \| [^\n]+ \| [^\n]+ \| [^\n]+ \|$/gm)].map(m => m[1]);

describe('Wft full-course and mock-exam integrity', () => {
  it('ships all twelve modules and maps the exact 171 official objectives without invented codes', () => {
    expect(course.study!.stage).toBe('course');
    expect(course.modules).toHaveLength(12);
    expect(course.study!.roadmap.every(m => m.status === 'available')).toBe(true);
    expect(inventory).toHaveLength(171);
    expect(new Set(inventory).size).toBe(171);
    expect(new Set(lessons.flatMap(l => l.objectiveIds ?? []))).toEqual(new Set(inventory));
  });

  it('provides two distinct sets with the published knowledge, conduct and task weighting', () => {
    expect(exams).toHaveLength(2);
    expect(new Set(exams.map(e => e.id)).size).toBe(2);
    const prompts = exams.flatMap(e => e.questions.map(q => q.prompt));
    expect(new Set(prompts).size).toBe(prompts.length);
    const ids = exams.flatMap(e => e.questions.map(q => q.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const exam of exams) {
      expect(exam.minutes).toBe(120);
      expect(exam.questions).toHaveLength(42);
      expect(exam.questions.map(q => q.section)).toEqual([...Array(21).fill('kb'), ...Array(2).fill('pg'), ...Array(19).fill('vc')]);
      expect(exam.questions.reduce((n, q) => n + mockMaxPoints(q), 0)).toBe(63);
      for (const [task, level, count] of [[1, 'skill', 10], [1, 'competence', 4], [2, 'skill', 2], [2, 'competence', 3]] as const) {
        expect(exam.questions.filter(q => q.section === 'vc' && q.task === task && q.level === level)).toHaveLength(count);
      }
      expect(new Set(exam.questions.map(q => q.kind))).toEqual(new Set(['single', 'multi', 'number', 'dropdown', 'order']));
      for (const kind of ['multi', 'dropdown', 'order']) expect(exam.questions.filter(q => q.kind === kind).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('resolves remediation and sources, validates answer shapes and grades every authored key', () => {
    for (const exam of exams) for (const q of exam.questions) {
      expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
      expect(q.explanation.trim().length, q.id).toBeGreaterThan(0);
      for (const text of [q.prompt, q.case ?? '', q.explanation, ...(q.options ?? [])]) expect(text, q.id).not.toMatch(/<\/?[a-z][^>]*>/i);
      expect(q.lessonIds.length, q.id).toBeGreaterThan(0);
      const related = lessons.filter(l => q.lessonIds.includes(l.id));
      expect(related.length, q.id).toBe(q.lessonIds.length);
      expect(q.objectiveIds.length, q.id).toBeGreaterThan(0);
      expect(q.objectiveIds.every(id => inventory.includes(id)), q.id).toBe(true);
      expect(q.objectiveIds.every(id => related.some(l => l.objectiveIds?.includes(id))), q.id).toBe(true);
      expect(q.sourceIds.length, q.id).toBeGreaterThan(0);
      for (const id of q.sourceIds) expect(course.sources?.[id], `${q.id}: source ${id}`).toBeDefined();
      expect(gradeMockQuestion(q, q.answer), q.id).toMatchObject({ correct: true, complete: true, points: mockMaxPoints(q) });
      expect(gradeMockQuestion(q, undefined), q.id).toMatchObject({ points: 0, complete: false });
      if (q.kind === 'number') {
        expect(Number.isFinite(q.answer), q.id).toBe(true);
        expect(q.unit, q.id).toBeTruthy();
        expect(q.tolerance, q.id).toBeGreaterThanOrEqual(0);
      } else if (q.kind === 'dropdown') {
        expect(q.parts!.length, q.id).toBeGreaterThanOrEqual(2);
        expect(q.answer, q.id).toHaveLength(q.parts!.length);
      } else {
        expect(new Set(q.options).size, q.id).toBe(q.options!.length);
        if (q.kind === 'order') expect(q.answer, q.id).not.toEqual(q.options!.map((_, i) => i));
        if (q.kind === 'multi') expect((q.answer as number[]).length, q.id).toBeLessThan(q.options!.length);
      }
    }
  });

  it('exposes mock practice only for the study course and retains SQL exam routes', () => {
    expect(parseRoute(course, '#mocks').kind).toBe('mocks');
    const sql = loadCourse().course;
    expect(parseRoute(sql, '#mocks').kind).toBe('home');
    expect(parseRoute(sql, '#exam').kind).toBe('exam');
    expect(parseRoute(sql, '#certificate').kind).toBe('certificate');
  });
});
