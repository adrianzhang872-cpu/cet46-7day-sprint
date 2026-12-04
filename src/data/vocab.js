import c4d1 from './cet4/day1.json';
import c4d2 from './cet4/day2.json';
import c4d3 from './cet4/day3.json';
import c4d4 from './cet4/day4.json';
import c4d5 from './cet4/day5.json';
import c4d6 from './cet4/day6.json';
import c4d7 from './cet4/day7.json';

import c6d1 from './cet6/day1.json';
import c6d2 from './cet6/day2.json';
import c6d3 from './cet6/day3.json';
import c6d4 from './cet6/day4.json';
import c6d5 from './cet6/day5.json';
import c6d6 from './cet6/day6.json';
import c6d7 from './cet6/day7.json';

const DAY_META = [
  {
    day: 1,
    title: '变化、趋势与影响',
    subtitle: 'Change, Trend & Impact',
  },
  {
    day: 2,
    title: '态度、观点与逻辑',
    subtitle: 'Attitude, Viewpoint & Logic',
  },
  {
    day: 3,
    title: '程度、属性与特征',
    subtitle: 'Degree, Attribute & Trait',
  },
  {
    day: 4,
    title: '措施、行为与解决',
    subtitle: 'Measure, Action & Solution',
  },
  {
    day: 5,
    title: '社会、经济与职场',
    subtitle: 'Society, Economy & Career',
  },
  {
    day: 6,
    title: '科技、科研与环境',
    subtitle: 'Tech, Research & Ecology',
  },
  {
    day: 7,
    title: '心理、健康、教育与短语',
    subtitle: 'Mind, Health, Edu & Phrases',
  },
];

const RAW_BY_LEVEL = {
  cet4: [c4d1, c4d2, c4d3, c4d4, c4d5, c4d6, c4d7],
  cet6: [c6d1, c6d2, c6d3, c6d4, c6d5, c6d6, c6d7],
};

function buildLevelData(levelKey) {
  const days = DAY_META.map((meta, idx) => ({
    ...meta,
    words: RAW_BY_LEVEL[levelKey][idx],
  }));
  const allWords = days.flatMap((d) =>
    d.words.map((w) => ({ ...w, day: d.day, level: levelKey }))
  );
  const wordById = Object.fromEntries(allWords.map((w) => [w.id, w]));
  return { days, allWords, wordById };
}

export const LEVEL_DATA = {
  cet4: {
    key: 'cet4',
    badge: '4',
    shortLabel: '四级',
    name: '四级 7 天冲刺',
    tagline: 'CET-4 真题核心 350 词 · 夯实根基',
    desc: '精选 350 个四级阅读听力高频核心词与短语，7 大主题稳步突破',
    ...buildLevelData('cet4'),
  },
  cet6: {
    key: 'cet6',
    badge: '6',
    shortLabel: '六级',
    name: '六级 7 天冲刺',
    tagline: 'CET-6 真题高频 350 词 · 进阶拔高',
    desc: '剔除基础词，直击 350 个六级真题高频难点词与学术逻辑短语',
    ...buildLevelData('cet6'),
  },
};

export function getWordsForLevelDay(levelKey, dayNum) {
  const level = LEVEL_DATA[levelKey] || LEVEL_DATA.cet4;
  const found = level.days.find((d) => d.day === Number(dayNum));
  return found
    ? found.words.map((w) => ({ ...w, day: found.day, level: levelKey }))
    : [];
}
