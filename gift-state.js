/* Shared gift rules for the Node server and the GitHub Pages browser store. */
globalThis.GirasolState = (() => {
function hasDayOneAnswer(state) {
  const answer = state?.days?.['1']?.variables?.memoryAnswer;
  return typeof answer === 'string' && answer.trim().length > 0;
}
async function update(state, day, patch, now, loadContent) {
state = structuredClone(state);
const gift = state.days[String(day)];
if (!gift) throw new RangeError('Día inválido');
if (day > 1 && !hasDayOneAnswer(state)) {
  const error = new Error('Primero escribe y guarda tu respuesta al recuerdo del día 1, Reina. ♡');
  error.code = 'DAY_ONE_ANSWER_REQUIRED';
  throw error;
}
if (day === 1 && patch.variables && 'memoryAnswer' in patch.variables) {
  const answer = patch.variables.memoryAnswer;
  if (typeof answer !== 'string' || !answer.trim() || answer.trim().length > 2000) {
    const error = new Error('Escribe un recuerdo de entre 1 y 2000 caracteres.');
    error.code = 'INVALID_MEMORY_ANSWER';
    throw error;
  }
  patch = {...patch, variables:{...patch.variables, memoryAnswer:answer.trim(), memoryAnsweredAt:gift.variables.memoryAnsweredAt ?? now.toISOString()}};
}
if (day === 2) {
  const content = await loadContent(2);
  const noteIds = content.notes.map(note => note.id);
  const incoming = patch.variables && 'revealedReasons' in patch.variables ? patch.variables.revealedReasons : [];
  if (!Array.isArray(incoming) || incoming.some(id => !noteIds.includes(id))) {
    const error = new Error('Notitas inválidas.');
    error.code = 'INVALID_NOTES';
    throw error;
  }
  const previous = Array.isArray(gift.variables.revealedReasons) ? gift.variables.revealedReasons : [];
  const revealed = [...new Set([...previous, ...incoming])].filter(id => noteIds.includes(id)).sort();
  patch = {...patch, variables:{...patch.variables, revealedReasons:revealed, reasonsRead:revealed.length === noteIds.length}};
}
if (day === 4 && patch.variables) {
  const content = await loadContent(4);
  const supplied = 'datePreferences' in patch.variables;
  const preferences = supplied ? patch.variables.datePreferences : gift.variables.datePreferences;
  if (supplied && (!preferences || Array.isArray(preferences) || typeof preferences !== 'object' ||
    Object.keys(preferences).length !== content.questions.length ||
    content.questions.some(question => !question.options.some(option => option.value === preferences[question.id])))) {
    const error = new Error('Elige una opción de cada pareja para guardar nuestra cita.');
    error.code = 'INVALID_DATE_PLAN';
    throw error;
  }
  const complete = Boolean(preferences && content.questions.every(question => question.options.some(option => option.value === preferences[question.id])));
  patch = {...patch, variables:{...patch.variables, datePlanSaved:complete, datePlannedAt:complete ? gift.variables.datePlannedAt ?? now.toISOString() : null}};
}
if (day === 5 && patch.variables && 'savedCoupons' in patch.variables) {
  const content = await loadContent(5);
  const ids = content.coupons.map(coupon => coupon.id);
  const incoming = patch.variables.savedCoupons;
  if (!Array.isArray(incoming) || incoming.some(id => !ids.includes(id))) {
    const error = new Error('Ese vale no forma parte de esta sorpresa.');
    error.code = 'INVALID_COUPONS';
    throw error;
  }
  const previous = Array.isArray(gift.variables.savedCoupons) ? gift.variables.savedCoupons : [];
  patch = {...patch, variables:{...patch.variables, savedCoupons:[...new Set([...previous, ...incoming])].filter(id => ids.includes(id)).sort()}};
}
if (day === 6 && patch.variables) {
  const content = await loadContent(6);
  const supplied = 'quizAnswers' in patch.variables;
  const answers = supplied ? patch.variables.quizAnswers : gift.variables.quizAnswers;
  const complete = Boolean(answers && typeof answers === 'object' && !Array.isArray(answers) &&
    Object.keys(answers).length === content.questions.length &&
    content.questions.every(question => question.options.some(option => option.value === answers[question.id])));
  if (supplied && !complete) {
    const error = new Error(`Responde las ${content.questions.length} preguntitas para ver tu resultado, Reina.`);
    error.code = 'INVALID_QUIZ';
    throw error;
  }
  const score = complete ? content.questions.filter(question => answers[question.id] === question.correct).length : null;
  const wager = gift.variables.quizWager ?? (supplied && complete ? {
    score, total:content.questions.length, minimumCorrect:content.wager.minimumCorrect,
    payer:score >= content.wager.minimumCorrect ? 'me' : 'reina',
    answers:{...answers}, decidedAt:now.toISOString()
  } : null);
  patch = {...patch, variables:{...patch.variables, quizScore:score, quizCompleted:complete, quizCompletedAt:complete ? gift.variables.quizCompletedAt ?? now.toISOString() : null, quizWager:wager}};
}
if (day === 8 && patch.variables) {
  const definition = await loadContent(8);
  const checking = patch.variables.mysteryCheck === true;
  if ('mysteryCheck' in patch.variables && !checking) {
    const error = new Error('Comprobación inválida.');
    error.code = 'INVALID_MYSTERY';
    throw error;
  }
  const positions = patch.variables.mysteryPositions ?? gift.variables.mysteryPositions ?? {};
  if (!globalThis.GirasolMystery.validPositions(definition, positions) ||
    ('mysteryPositions' in patch.variables && patch.variables.mysteryPositions === null)) {
    const error = new Error('El tablero contiene posiciones inválidas.');
    error.code = 'INVALID_MYSTERY';
    throw error;
  }
  const matches = globalThis.GirasolMystery.isSolution(definition, positions);
  if (gift.variables.mysterySolved && !matches) {
    const error = new Error('Este caso ya está resuelto, detective Reina.');
    error.code = 'INVALID_MYSTERY';
    throw error;
  }
  const previousAttempts = gift.variables.mysteryAttempts ?? 0;
  if (!gift.variables.mysterySolved && previousAttempts >= definition.maxAttempts &&
    (checking || 'mysteryPositions' in patch.variables)) {
    const error = new Error('Ya usaste tus tres oportunidades, Reina.');
    error.code = 'MYSTERY_ATTEMPTS_EXHAUSTED';
    throw error;
  }
  if (checking && Object.keys(positions).length !== definition.suspects.length) {
    const error = new Error('Coloca a los cuatro sospechosos antes de comprobar. Este tablero no gasta un intento.');
    error.code = 'INVALID_MYSTERY';
    throw error;
  }
  const attempts = previousAttempts + (checking && !gift.variables.mysterySolved ? 1 : 0);
  const solved = Boolean(gift.variables.mysterySolved || checking && matches);
  const culprit = solved ? definition.suspects.find(person => globalThis.GirasolMystery.room(definition, positions[person.id]) === definition.stolenRoom).id : null;
  const {mysteryCheck, ...variables} = patch.variables;
  patch = {...patch, variables:{...variables, mysteryPositions:positions, mysterySolved:solved,
    mysteryAttempts:attempts, mysteryExhausted:!solved && attempts >= definition.maxAttempts,
    mysteryCulprit:culprit, mysterySolvedAt:solved ? gift.variables.mysterySolvedAt ?? now.toISOString() : null}};
}
if (patch.opened === true) { gift.opened = true; gift.openedAt ??= now.toISOString(); }
if (patch.variables) gift.variables = {...gift.variables, ...patch.variables};
state.updatedAt = now.toISOString();
return state;
}
return Object.freeze({hasDayOneAnswer, update});
})();
