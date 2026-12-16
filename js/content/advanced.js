// Question makers for the older lessons (Grades 5–12 extensions and Adults). Data is in advanced_data.js.
import { pick } from '../core/ui.js';
import { choice, card } from './explore.js';
import { PASSAGES, SORTS, PAIRS, PAIRS_ASK, FIX, SPOT } from './explore_data.js';
import { MCQ, ADV_PASSAGES, ADV_SORTS, ADV_PAIRS, ADV_PAIRS_ASK, ADV_FIX, ADV_SPOT } from './advanced_data.js';

// The shared question makers (comprehension, sort, pairs, fix, spot) read these tables, so the new data joins them.
Object.assign(PASSAGES, ADV_PASSAGES); Object.assign(SORTS, ADV_SORTS); Object.assign(PAIRS, ADV_PAIRS);
Object.assign(PAIRS_ASK, ADV_PAIRS_ASK); Object.assign(FIX, ADV_FIX); Object.assign(SPOT, ADV_SPOT);

// One multiple-choice question from a set, with the reason shown in the worked answer.
function mcq({ set }) {
  const S = MCQ[set], [q, right, wrong, why] = pick(S.items);
  const filled = q.includes('___') ? q.replace('___', `<b>${right}</b>`) : '';
  const show = q ? card(q.replace('___', '<span class="gap">___</span>')) : '';
  const solution = [filled || `<b>${right}</b>`, why].filter(Boolean);
  return choice(S.ask || q, S.ask ? show : '', right, wrong, { hint: S.hint, solution });
}

export const GEN_ADV = { mcq };
