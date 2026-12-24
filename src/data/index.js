import { lesson1 as u1l1 } from './unit1/lesson1';
import { lesson2 as u1l2 } from './unit1/lesson2';
import { lesson3 as u1l3 } from './unit1/lesson3';
import { lesson4 as u1l4 } from './unit1/lesson4';

import { lesson1 as u2l1 } from './unit2/lesson1';
import { lesson2 as u2l2 } from './unit2/lesson2';
import { lesson3 as u2l3 } from './unit2/lesson3';
import { lesson4 as u2l4 } from './unit2/lesson4';

export const UNITS = [
  {
    id: 'unit-1',
    number: 1,
    title: 'Myths and Literature',
    subtitleBn: 'ইউনিট ১ · পুরাণ ও সাহিত্য (Lessons 1–4)',
    lessons: [u1l1, u1l2, u1l3, u1l4],
  },
  {
    id: 'unit-2',
    number: 2,
    title: 'Education and Life',
    subtitleBn: 'ইউনিট ২ · শিক্ষা ও জীবন (Lessons 1–4)',
    lessons: [u2l1, u2l2, u2l3, u2l4],
  },
];
