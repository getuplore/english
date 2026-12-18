// All "Learn first" explainers for Grades 2 and up, keyed by lesson id. (Little Learners' phonics intros are in explainers.js.)
import { LEARN_EX } from './learn_explore.js';
import { LEARN_ADV } from './learn_advanced.js';

export const LEARN = { ...LEARN_ADV, ...LEARN_EX };
