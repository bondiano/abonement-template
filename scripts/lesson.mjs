#!/usr/bin/env node
// npm run lesson NN: ветка lesson-NN от стартовой точки урока NN.
// Текущую работу не трогает: при незакоммиченных правках останавливается.
import { execFileSync } from 'node:child_process';

const TEMPLATE = 'https://github.com/bondiano/abonement-template.git';

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const lesson = process.argv[2] ?? '';
if (!/^\d{1,2}$/.test(lesson)) fail('Укажи номер урока: npm run lesson 32');
const nn = lesson.padStart(2, '0');
const tag = `${nn}-start`;
const hasTag = () => tryGit('rev-parse', '--verify', '--quiet', `refs/tags/${tag}`) !== null;

if (git('status', '--porcelain') !== '') {
  fail('Есть незакоммиченные правки. Закоммить их или убери в stash, потом повтори.');
}
// В репозиторий из шаблона теги не копируются: берём нужный из самого шаблона.
if (!hasTag()) tryGit('fetch', '--quiet', '--no-tags', TEMPLATE, `refs/tags/${tag}:refs/tags/${tag}`);
if (!hasTag()) {
  console.log(`У урока ${nn} нет своей стартовой точки: работай в текущей ветке.`);
  process.exit(0);
}

const branch = `lesson-${nn}`;
if (tryGit('rev-parse', '--verify', '--quiet', `refs/heads/${branch}`) !== null) {
  fail(`Ветка ${branch} уже есть: git switch ${branch}`);
}
git('switch', '-c', branch, tag);
console.log(`Готово: ветка ${branch} от ${tag}. Прежняя работа осталась в своей ветке.`);
