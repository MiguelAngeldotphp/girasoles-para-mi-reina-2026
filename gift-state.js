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
if (day === 9 && patch.variables && 'revealedAdmiration' in patch.variables) {
  const content = await loadContent(9);
  const ids = content.cards.map(card => card.id);
  const incoming = patch.variables.revealedAdmiration;
  if (!Array.isArray(incoming) || incoming.some(id => !ids.includes(id))) {
    const error = new Error('Ese girasol no forma parte de esta sorpresa.');
    error.code = 'INVALID_ADMIRATION';
    throw error;
  }
  const previous = Array.isArray(gift.variables.revealedAdmiration) ? gift.variables.revealedAdmiration : [];
  const revealed = [...new Set([...previous, ...incoming])].filter(id => ids.includes(id)).sort();
  patch = {...patch, variables:{...patch.variables, revealedAdmiration:revealed, admirationRead:revealed.length === ids.length}};
}
if (day === 10) {
  const definition = await loadContent(10), engine = globalThis.GirasolPuzzle;
  const variables = patch.variables ?? {}, previous = gift.variables.puzzleOrder;
  const moving = 'puzzleOrder' in variables, shuffling = variables.puzzleShuffle === true;
  const invalid = message => { const error = new Error(message); error.code = 'INVALID_PUZZLE'; throw error; };
  if (('puzzleShuffle' in variables && !shuffling) || (moving && shuffling)) invalid('Movimiento inválido.');
  if (previous !== undefined && !engine.validOrder(definition.size, previous)) invalid('No pudimos leer el tablero guardado. Conserva este navegador e inténtalo de nuevo.');
  let order = previous ?? engine.shuffle(definition.size), moves = gift.variables.puzzleMoves ?? 0;
  if (shuffling) { order = engine.shuffle(definition.size); moves = 0; }
  if (moving) {
    if (!engine.validOrder(definition.size, variables.puzzleOrder) || !previous ||
      engine.isSolved(previous) || !engine.isSwap(previous, variables.puzzleOrder)) {
      invalid('Intercambia solo dos piezas. Si abriste otra pestaña, actualiza el progreso para continuar.');
    }
    order = variables.puzzleOrder;
    moves++;
  }
  const solved = engine.isSolved(order);
  const {puzzleShuffle, ...savedVariables} = variables;
  patch = {...patch, variables:{...savedVariables, puzzleOrder:order, puzzleMoves:moves, puzzleSolved:solved,
    puzzleSolvedAt:gift.variables.puzzleSolvedAt ?? (solved ? now.toISOString() : null),
    ...(solved ? {taskCompleted:true} : {})}};
}
if (day === 11 && patch.variables && ('phraseRanking' in patch.variables || 'extraPhrase' in patch.variables)) {
  const definition = await loadContent(11), ids = definition.phrases.map(phrase => phrase.id);
  const ranking = patch.variables.phraseRanking ?? gift.variables.phraseRanking;
  const extra = 'extraPhrase' in patch.variables ? patch.variables.extraPhrase : gift.variables.extraPhrase ?? '';
  if (!Array.isArray(ranking) || ranking.length !== ids.length || new Set(ranking).size !== ids.length || ranking.some(id => !ids.includes(id))) {
    const error = new Error('Ordena las cinco frases, sin repetir ni dejar ninguna fuera.');
    error.code = 'INVALID_PHRASE_RANKING';
    throw error;
  }
  if (typeof extra !== 'string' || extra.trim().length > 200) {
    const error = new Error('La frase adicional puede tener hasta 200 caracteres.');
    error.code = 'INVALID_EXTRA_PHRASE';
    throw error;
  }
  patch = {...patch, variables:{...patch.variables, phraseRanking:[...ranking], extraPhrase:extra.trim(),
    phraseRankingSaved:true, phraseRankingSavedAt:gift.variables.phraseRankingSavedAt ?? now.toISOString(), taskCompleted:true}};
}
if (day === 13 && patch.variables && ['storyAction','storyAnswers','storyVariant'].some(key => key in patch.variables)) {
  const definition = await loadContent(13), engine = globalThis.GirasolStory;
  const action = patch.variables.storyAction;
  if (!['generate','favorite'].includes(action)) {
    const error = new Error('Elige crear una historia o guardar tu favorita.');
    error.code = 'INVALID_STORY_ACTION';
    throw error;
  }
  if (action === 'generate') {
    const story = engine.compose(definition, patch.variables.storyAnswers, patch.variables.storyVariant);
    const {storyAction, ...variables} = patch.variables;
    patch = {...patch, variables:{...variables, storyAnswers:story.answers, storyVariant:story.variantId, storyGeneratedAt:now.toISOString()}};
  } else {
    const story = engine.compose(definition, gift.variables.storyAnswers, gift.variables.storyVariant);
    patch = {...patch, variables:{storyFavorite:{...story, savedAt:now.toISOString()}, taskCompleted:true}};
  }
}
if (day === 14 && patch.variables && 'questionVoucherQuestions' in patch.variables) {
  const definition = await loadContent(14);
  const questions = patch.variables.questionVoucherQuestions;
  if (!Array.isArray(questions) || questions.length !== definition.questionCount ||
    questions.some(question => typeof question !== 'string' || !question.trim() || question.trim().length > definition.maxLength)) {
    const error = new Error(`Escribe tus tres preguntas, de 1 a ${definition.maxLength} caracteres cada una, antes de guardar tu vale, Reina.`);
    error.code = 'INVALID_QUESTION_VOUCHER';
    throw error;
  }
  patch = {...patch,variables:{...patch.variables,questionVoucherQuestions:questions.map(question => question.trim()),
    questionVoucherSaved:true,questionVoucherSavedAt:gift.variables.questionVoucherSavedAt ?? now.toISOString(),taskCompleted:true}};
}
if (day === 23 && patch.variables) {
  const variables = patch.variables;
  const derived = ['yearReflectionComplete','yearReflectionSavedAt','yearReflectionUpdatedAt','yearReflectionCompletedAt'];
  const invalid = () => {
    const error = new Error('Escribe tus respuestas con calma y elige una nota del 1 al 10. No pudimos guardar esos datos.');
    error.code = 'INVALID_REFLECTION';
    throw error;
  };
  if (derived.some(key => key in variables)) invalid();
  if ('yearReflection' in variables) {
    const definition = await loadContent(23);
    const ids = definition.fields.map(field => field.id);
    const incoming = variables.yearReflection;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming) ||
      Object.keys(incoming).some(key => ![...ids,'rating'].includes(key)) ||
      ids.some(id => id in incoming && (typeof incoming[id] !== 'string' || incoming[id].length > definition.maxLength)) ||
      ('rating' in incoming && incoming.rating !== null && (!Number.isInteger(incoming.rating) || incoming.rating < 1 || incoming.rating > 10))) invalid();
    const previous = gift.variables.yearReflection ?? {};
    const reflection = Object.fromEntries(ids.map(id => [id,incoming[id] ?? previous[id] ?? '']));
    reflection.rating = 'rating' in incoming ? incoming.rating : previous.rating ?? null;
    const complete = ids.every(id => reflection[id].trim()) && Number.isInteger(reflection.rating);
    const hasWords = ids.some(id => reflection[id].trim()) || reflection.rating !== null;
    patch = {...patch,variables:{...variables,yearReflection:reflection,yearReflectionComplete:complete,
      yearReflectionSavedAt:gift.variables.yearReflectionSavedAt ?? (hasWords ? now.toISOString() : null),
      yearReflectionUpdatedAt:now.toISOString(),
      yearReflectionCompletedAt:gift.variables.yearReflectionCompletedAt ?? (complete ? now.toISOString() : null),
      ...(complete ? {taskCompleted:true} : {})}};
  }
}
if (day === 17 && patch.variables && 'dogChatReplies' in patch.variables) {
  const definition = await loadContent(17);
  const incoming = patch.variables.dogChatReplies;
  const previous = gift.variables.dogChatReplies ?? {};
  const invalid = message => { const error = new Error(message); error.code = 'INVALID_DOG_CHAT'; throw error; };
  const valid = replies => replies && typeof replies === 'object' && !Array.isArray(replies) &&
    Object.keys(replies).every(id => definition.stages.some(stage => stage.id === id && stage.replies.some(reply => reply.id === replies[id])));
  if (!valid(incoming) || !valid(previous)) invalid('No pudimos guardar esa respuesta. Actualiza el progreso y vuelve a intentarlo.');
  for (const id of Object.keys(incoming)) if (id in previous && incoming[id] !== previous[id]) {
    invalid('Esa parte de la conversación ya está guardada. Actualiza el progreso para continuar.');
  }
  const replies = {...previous,...incoming};
  let gap = false;
  for (const stage of definition.stages) {
    if (!(stage.id in replies)) gap = true;
    else if (gap) invalid('Chester y Coco todavía no llegaron a esa parte de la conversación.');
  }
  const complete = definition.stages.every(stage => stage.id in replies);
  patch = {...patch,variables:{...patch.variables,dogChatReplies:replies,dogChatCompleted:complete,
    dogChatCompletedAt:complete ? gift.variables.dogChatCompletedAt ?? now.toISOString() : null,
    ...(complete ? {taskCompleted:true} : {})}};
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
