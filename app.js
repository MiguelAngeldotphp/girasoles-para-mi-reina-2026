const themes = [
 ['El comienzo','Una pequeña bienvenida para comenzar este diciembre juntos.','✉','para empezar'],
 ['Eso que me gusta de ti','Un lugar para esas pequeñas cosas tuyas que me hacen sonreír.','♡','un poquito de ti'],
 ['Nuestro primer recuerdo','Aquí podremos guardar una foto de un momento especial.','✧','un recuerdo'],
 ['Una cita a tu gusto, Reina','Tú pones los gustos; yo me encargo del plan.','♡','una cita juntos'],
 ['Volvamos a Larcomar, Reina','Un vale para repetir la salida que lo cambió todo.','♡','volvamos juntos'],
 ['A ver cuánto sabes','Un pequeño juego sobre nosotros está por llegar.','?','¿jugamos?'],
 ['Huancaya, contigo','Por muchos más viajes a tu lado.','▧','nuestro viaje'],
 ['¿Quién se robó el octavo girasol?','Un misterio para mi detective favorita.','?','un pequeño misterio'],
 ['Tres cosas que admiro de ti','Tres girasoles para descubrir un poquito de lo que admiro de ti.','✿','raspa y descubre'],
 ['Nuestro recuerdo, pieza a pieza','Nueve piezas y una foto muy nuestra.','▧','¿lo armamos?'],
 ['El top 5 de nuestras frases','Un ranking para ese idioma que solo nosotros entendemos.','☼','muy nosotros'],
 ['Un recordatorio para ti','Un girasol para leer con calma y llevar contigo.','✉','para recordar'],
 ['Nuestra historia más absurda','Cinco respuestas para inventar una aventura muy nuestra.','✧','nuestro pequeño caos'],
 ['Tres preguntas, cero escapatorias','Tres preguntas tuyas, tres respuestas de tu Loquito.','?','tú preguntas'],
 ['Reina, Chester y Coco','Un retratito de ustedes tres, rodeados de girasoles.','▧','para guardar'],
 ['Beso Francés','','♡','para ti'],
 ['Chester y Coco tomaron el control','Hoy el girasol está en otras patas.','🐾','tienen un mensaje'],
 ['Lunares, contigo','Una canción y un cielo para Ariana.','☾','para escuchar'],
 ['Mi Celeste favorito','','♡','para ti'],
 ['Un abrazo a distancia','Un abrazo para volver cuando lo necesites.','♡','cerquita de ti'],
 ['Juan Valdez','','♡','tú me invitas'],
 ['Noche de skin care','','♡','para cuidarnos'],
 ['Tu año, con tus palabras','Un espacio para contar cómo estás y mirar tu año con cariño.','✎','un ratito para ti'],
 ['Mi regalo eres tú','El último girasol guarda una carta navideña para ti.','✿','el gran día']
];
const schedule = globalThis.CalendarSchedule;
let opened = new Set(), giftState, serverClock, busy = false, dayOne, dayTwo, dayThree, dayFour, dayFive, daySix, daySeven, dayEight, dayNine, dayTen, dayEleven, dayTwelve, dayThirteen, dayFourteen, dayFifteen, daySixteen, daySeventeen, dayEighteen, dayNineteen, dayTwenty, dayTwentyOne, dayTwentyTwo, dayTwentyThree, dayTwentyFour, quizAdvance, mysteryCheck, scratchCleanup, puzzleCleanup, rankingControls, storyControls, questionControls, dogChatControls, lunaresControls, hugControls, reflectionControls, finaleControls;
function now() {
  return serverClock ? new Date(serverClock.time + performance.now() - serverClock.received) : new Date();
}
function notify(message = '', error = false, target = '#save-status') {
  const element = document.querySelector(target);
  element.textContent = message;
  element.classList.toggle('is-error', error);
}
function applyState(payload) {
  giftState = payload.state;
  serverClock = {time:Date.parse(payload.serverTime), received:performance.now()};
  opened = new Set(Object.entries(giftState.days).filter(([, gift]) => gift.opened).map(([day]) => Number(day)));
  render();
}
async function api(url, options) {
  if (location.protocol === 'file:') throw new Error('No pudimos conectar con tu jardín. Inténtalo de nuevo en un momento.');
  if (globalThis.GirasolBrowserStore && url.startsWith('/api/')) return globalThis.GirasolBrowserStore.request(url, options);
  let response;
  try { response = await fetch(new URL(url.replace(/^\//, ''), document.baseURI), {...options, cache:'no-store', signal:AbortSignal.timeout(10000)}); }
  catch { throw new Error('No pudimos conectar para guardar tu progreso. Revisa la conexión e inténtalo de nuevo.'); }
  let payload;
  try { payload = await response.json(); } catch { throw new Error('No pudimos recuperar tu progreso. Inténtalo de nuevo en un momento.'); }
  if (!response.ok) {
    const error = new Error(payload.error || 'No se pudo guardar el progreso.');
    error.dayStatus = payload.dayStatus;
    error.code = payload.code;
    throw error;
  }
  return payload;
}
async function loadState({silent = false} = {}) {
  try { applyState(await api('/api/state')); return true; }
  catch (error) { if (!silent) notify(error.message, true); return false; }
}
async function updateGift(day, patch) {
  const payload = await api(`/api/days/${day}`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(patch)});
  applyState(payload);
}
const grid = document.querySelector('#days');
const dialog = document.querySelector('#day-dialog');
const guardian = document.querySelector('#guardian-dialog');
const futureMessages = [
  'No seas ansiosa 😏',
  '¡Ajá! Te vi intentando adelantarte 👀',
  'Un girasol a la vez, Reina 🌻',
  'Paciencia, que lo bonito se hace esperar ♡',
  'Ese regalito todavía está en secreto 🤫',
  'No vale hacer trampa, curiosita 😌'
];
const pastMessages = [
  'Ese girasol ya tuvo su día 🌻',
  '¡Te me fuiste al pasado! 👀',
  'La sorpresa de hoy te espera en otra casilla ♡'
];
let selected = 1, messageIndex = 0;
function hasMemoryAnswer() {
  const answer = giftState?.days?.['1']?.variables?.memoryAnswer;
  return typeof answer === 'string' && answer.trim().length > 0;
}
function syncTaskButton() {
  const button = document.querySelector('#complete-day');
  button.hidden = [14,16,17,18,19,20,21,22,23,24].includes(selected);
  const completed = giftState?.days?.[String(selected)]?.variables?.taskCompleted === true;
  button.textContent = completed ? '✓ Tarea cumplida' : 'Marcar tarea cumplida ✓';
  button.disabled = completed;
  button.setAttribute('aria-pressed', String(completed));
}
function render() {
  const focusedDay = document.activeElement?.closest('.day')?.dataset.day;
  const instant = now();
  grid.replaceChildren();
  themes.forEach((theme, index) => {
    const day = index + 1, state = schedule.status(day, instant), available = state !== 'future';
    const pendingMemory = day === 1 && state === 'past' && giftState && !hasMemoryAnswer();
    const completed = giftState?.days?.[String(day)]?.variables?.taskCompleted === true;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.day = day;
    b.className = 'day' + (day === 24 ? ' day-special' : '') +
      (opened.has(day) ? ' opened' : '') + (state === 'today' ? ' is-today' : state === 'past' ? ' is-past' : ' is-locked');
    if (state === 'today') b.setAttribute('aria-current', 'date');
    b.setAttribute('aria-label', `Día ${day}, ${pendingMemory ? 'recuerdo pendiente' : state === 'today' ? 'sorpresa de hoy' : state === 'past' ? 'sorpresa disponible' : 'todavía cerrado'}${opened.has(day) ? ', ya abierto' : ''}${completed ? ', tarea cumplida' : ''}`);
    b.innerHTML = `<span class="day-label">DICIEMBRE</span><span class="day-number">${String(day).padStart(2, '0')}</span><span class="day-icon" aria-hidden="true">${available ? theme[2] : '♧'}</span><span class="day-caption">${completed ? 'tarea cumplida' : pendingMemory ? 'tu recuerdo pendiente' : opened.has(day) ? 'ya lo abriste' : state === 'today' ? 'ábreme hoy' : state === 'past' ? 'ábreme' : 'a su tiempo'}</span>`;
    b.addEventListener('click', () => showDay(day));
    grid.append(b);
  });
  document.querySelector('#progress-text').textContent = `${opened.size} de 24 descubiertos`;
  document.querySelector('#progress-bar').style.width = `${opened.size / 24 * 100}%`;
  if (focusedDay) grid.querySelector(`[data-day="${focusedDay}"]`)?.focus();
  syncTaskButton();
}
function showGuardian(day, state) {
  guardian.dataset.action = 'wait';
  document.querySelector('#wait-guardian').textContent = 'Está bien, tendré paciencia ♡';
  const messages = state === 'future' ? futureMessages : pastMessages;
  document.querySelector('#guardian-title').textContent = messages[messageIndex++ % messages.length];
  document.querySelector('#guardian-copy').textContent = state === 'future'
    ? `Esta sorpresa es para el ${day} de diciembre. Vuelve ese día y la abrimos juntos. Te prometo que la espera será bonita. ♡`
    : `Esta sorpresa era para el ${day} de diciembre. Solo se puede abrir la casilla de la fecha actual. ♡`;
  guardian.showModal();
}
function showMemoryReminder() {
  guardian.dataset.action = 'answer';
  document.querySelector('#guardian-title').textContent = 'Nos falta un recuerdito, Reina ♡';
  document.querySelector('#guardian-copy').textContent = 'Antes de abrir los siguientes girasoles, escribe y guarda una respuesta a nuestra foto del día 1. Recuerda: solo respuestas incorrectas 😏. Puedes volver a esa pregunta aunque ese día ya haya pasado. 🌻';
  document.querySelector('#wait-guardian').textContent = 'Responder al recuerdo ♡';
  guardian.showModal();
}
function buildNotes(content) {
  const progress = document.createElement('p');
  progress.className = 'note-count';
  progress.setAttribute('aria-live', 'polite');
  const stack = document.createElement('div');
  stack.className = 'notes-stack';
  const closing = document.createElement('p');
  closing.className = 'notes-closing';
  closing.textContent = dayTwo.closing;
  const cards = [];
  function syncNotes() {
    const revealed = (giftState.days['2'].variables.revealedReasons ?? []).filter(id => dayTwo.notes.some(note => note.id === id));
    const total = dayTwo.notes.length;
    for (const card of cards) {
      const read = revealed.includes(card.note.id);
      card.button.setAttribute('aria-expanded', String(read));
      card.message.hidden = !read;
      card.label.textContent = read ? card.note.title : card.note.teaser;
      card.hint.textContent = read ? 'una cosita que me gusta de ti' : 'Toca para abrir tu notita';
      card.seal.textContent = read ? '♡' : '✉';
    }
    progress.textContent = `${revealed.length} de ${total} notitas descubiertas`;
    closing.hidden = revealed.length < total;
    document.querySelector('#keep').textContent = revealed.length === total ? `${dayTwo.buttonLabel} ♡` : 'Seguir después ♡';
    if (revealed.length === total) notify(dayTwo.savedMessage, false, '#gift-save-status');
  }
  for (const note of dayTwo.notes) {
    const card = document.createElement('section');
    card.className = 'love-note';
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', `note-${note.id}`);
    const seal = document.createElement('span');
    seal.className = 'note-seal';
    seal.setAttribute('aria-hidden', 'true');
    const heading = document.createElement('span');
    const label = document.createElement('span');
    label.className = 'note-label';
    const hint = document.createElement('span');
    hint.className = 'note-hint';
    heading.append(label, hint);
    button.append(seal, heading);
    const message = document.createElement('p');
    message.id = `note-${note.id}`;
    message.className = 'note-message';
    message.textContent = note.text;
    button.addEventListener('click', async () => {
      if (busy) return;
      const read = giftState.days['2'].variables.revealedReasons?.includes(note.id);
      if (read) {
        message.hidden = !message.hidden;
        button.setAttribute('aria-expanded', String(!message.hidden));
        return;
      }
      busy = true;
      for (const item of cards) item.button.disabled = true;
      try {
        await updateGift(2, {variables:{revealedReasons:[note.id]}});
        syncNotes();
      } catch (error) {
        if (error.dayStatus) { dialog.close(); showGuardian(2, error.dayStatus); }
        else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
        else notify(error.message, true, '#gift-save-status');
      } finally {
        busy = false;
        for (const item of cards) item.button.disabled = false;
      }
    });
    card.append(button, message);
    stack.append(card);
    cards.push({note, button, message, label, hint, seal});
  }
  content.append(progress, stack, closing);
  syncNotes();
}
function showDateTicket() {
  const ticket = document.querySelector('#date-ticket');
  const preferences = giftState.days['4'].variables.datePreferences;
  ticket.replaceChildren();
  const flower = document.createElement('span');
  flower.textContent = '✿';
  flower.className = 'dialog-flower';
  flower.setAttribute('aria-hidden', 'true');
  const heading = document.createElement('h3');
  heading.className = 'ticket-heading';
  heading.textContent = dayFour.ticketTitle;
  const summary = document.createElement('dl');
  summary.className = 'ticket-summary';
  for (const question of dayFour.questions) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = question.legend;
    const description = document.createElement('dd');
    description.textContent = question.options.find(option => option.value === preferences[question.id]).label;
    row.append(term, description);
    summary.append(row);
  }
  const message = document.createElement('p');
  message.className = 'ticket-confirmation';
  message.textContent = dayFour.confirmation;
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'edit-date';
  edit.textContent = dayFour.editLabel;
  edit.addEventListener('click', () => {
    ticket.hidden = true;
    document.querySelector('#date-form').hidden = false;
    document.querySelector('#keep').textContent = `${dayFour.buttonLabel} ♡`;
    notify('', false, '#gift-save-status');
    document.querySelector('#date-form input').focus();
  });
  ticket.append(flower, heading, summary, message, edit);
  document.querySelector('#date-form').hidden = true;
  ticket.hidden = false;
  document.querySelector('#keep').textContent = 'Volver al jardín ♡';
}
function buildDatePlan(content) {
  const form = document.createElement('form');
  form.id = 'date-form';
  form.className = 'date-form';
  const saved = giftState.days['4'].variables.datePreferences;
  for (const question of dayFour.questions) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'date-question';
    const legend = document.createElement('legend');
    legend.textContent = question.legend;
    const options = document.createElement('div');
    options.className = 'date-options';
    for (const option of question.options) {
      const label = document.createElement('label');
      label.className = 'date-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = question.id;
      input.value = option.value;
      input.required = true;
      input.checked = saved?.[question.id] === option.value;
      const icon = document.createElement('span');
      icon.className = 'date-option-icon';
      icon.textContent = option.icon;
      icon.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      const title = document.createElement('span');
      title.className = 'date-option-title';
      title.textContent = option.label;
      const detail = document.createElement('span');
      detail.className = 'date-option-detail';
      detail.textContent = option.detail;
      text.append(title, detail);
      label.append(input, icon, text);
      options.append(label);
    }
    fieldset.append(legend, options);
    form.append(fieldset);
  }
  form.addEventListener('submit', event => { event.preventDefault(); saveDatePlan(); });
  const ticket = document.createElement('section');
  ticket.id = 'date-ticket';
  ticket.className = 'date-ticket';
  ticket.hidden = true;
  ticket.setAttribute('aria-label', 'Nuestra cita elegida');
  content.append(form, ticket);
  document.querySelector('#keep').textContent = `${dayFour.buttonLabel} ♡`;
  if (giftState.days['4'].variables.datePlanSaved && saved) showDateTicket();
}
async function saveDatePlan() {
  if (busy) return;
  if (!document.querySelector('#date-ticket').hidden) { dialog.close(); return; }
  const form = document.querySelector('#date-form');
  if (!form.reportValidity()) return;
  const preferences = Object.fromEntries(new FormData(form));
  const button = document.querySelector('#keep');
  busy = true;
  button.disabled = true;
  for (const input of form.elements) input.disabled = true;
  try {
    await updateGift(4, {variables:{datePreferences:preferences}});
    notify('', false, '#gift-save-status');
    showDateTicket();
  } catch (error) {
    if (error.dayStatus) { dialog.close(); showGuardian(4, error.dayStatus); }
    else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
    else notify(error.message, true, '#gift-save-status');
  } finally {
    busy = false;
    button.disabled = false;
    for (const input of form.elements) input.disabled = false;
  }
}
function buildCoupons(content) {
  const summary = document.createElement('p');
  summary.className = 'coupon-summary';
  summary.setAttribute('aria-live', 'polite');
  const stack = document.createElement('div');
  stack.className = 'coupon-stack';
  const buttons = [];
  function syncCoupons() {
    const saved = (giftState.days['5'].variables.savedCoupons ?? []).filter(id => dayFive.coupons.some(coupon => coupon.id === id));
    summary.textContent = dayFive.coupons.length === 1
      ? saved.length ? 'Un recuerdo por revivir ♡' : 'Un vale, una salida muy nuestra'
      : `${saved.length} de ${dayFive.coupons.length} vales guardados`;
    for (const {button, coupon} of buttons) {
      const isSaved = saved.includes(coupon.id);
      button.textContent = isSaved ? dayFive.savedLabel : dayFive.saveLabel;
      button.disabled = isSaved;
      button.setAttribute('aria-label', `${isSaved ? 'Vale guardado' : 'Guardar vale'}: ${coupon.title}`);
      button.removeAttribute('aria-busy');
    }
  }
  for (const coupon of dayFive.coupons) {
    const card = document.createElement('section');
    card.className = 'coupon-card';
    const heading = document.createElement('div');
    heading.className = 'coupon-heading';
    const icon = document.createElement('span');
    icon.className = 'coupon-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = coupon.icon;
    const title = document.createElement('h3');
    title.textContent = coupon.title;
    heading.append(icon, title);
    const text = document.createElement('p');
    text.textContent = coupon.text;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'coupon-save';
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      for (const item of buttons) item.button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      try {
        await updateGift(5, {variables:{savedCoupons:[coupon.id]}});
        notify('', false, '#gift-save-status');
      } catch (error) {
        if (error.dayStatus) { dialog.close(); showGuardian(5, error.dayStatus); }
        else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
        else notify(error.message, true, '#gift-save-status');
      } finally { busy = false; syncCoupons(); }
    });
    buttons.push({button, coupon});
    card.append(heading, text, button);
    stack.append(card);
  }
  const closing = document.createElement('p');
  closing.className = 'coupon-closing';
  closing.textContent = dayFive.closing;
  content.append(summary, stack, closing);
  syncCoupons();
}
function buildQuiz(content) {
  let step = 0, answers = {}, showingResult = false;
  const total = daySix.questions.length;
  function showResult() {
    showingResult = true;
    content.replaceChildren();
    const result = document.createElement('section');
    result.className = 'quiz-result';
    const score = document.createElement('p');
    score.className = 'quiz-score';
    score.textContent = `${giftState.days['6'].variables.quizScore} / ${total}`;
    const heading = document.createElement('h3');
    heading.textContent = giftState.days['6'].variables.quizScore >= total - 1 ? daySix.goodResult : daySix.otherResult;
    const closing = document.createElement('p');
    closing.textContent = daySix.closing;
    const official = giftState.days['6'].variables.quizWager;
    const officialScore = document.createElement('p');
    officialScore.className = 'wager-score';
    officialScore.textContent = `Primer intento: ${official.score} de ${official.total} aciertos. La apuesta ya está decidida.`;
    const outcome = document.createElement('p');
    outcome.className = 'wager-outcome';
    outcome.textContent = official.payer === 'me' ? daySix.wager.winMessage : daySix.wager.loseMessage;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'quiz-retry';
    retry.textContent = daySix.wager.practiceLabel;
    retry.addEventListener('click', () => { answers = {}; step = 0; renderStep(); });
    result.append(score, heading, officialScore, outcome, closing, retry);
    content.append(result);
    document.querySelector('#keep').textContent = 'Volver al jardín ♡';
    notify('', false, '#gift-save-status');
  }
  function renderStep() {
    showingResult = false;
    content.replaceChildren();
    notify('', false, '#gift-save-status');
    const question = daySix.questions[step];
    const wager = document.createElement('aside');
    wager.className = 'quiz-wager';
    const wagerHeading = document.createElement('h3');
    wagerHeading.textContent = daySix.wager.title;
    const wagerRule = document.createElement('p');
    wagerRule.textContent = daySix.wager.rule;
    const attemptRule = document.createElement('p');
    attemptRule.className = 'wager-attempt';
    attemptRule.textContent = daySix.wager.attemptRule;
    wager.append(wagerHeading, wagerRule, attemptRule);
    const progress = document.createElement('p');
    progress.className = 'quiz-progress';
    progress.setAttribute('aria-live', 'polite');
    progress.textContent = `Pregunta ${step + 1} de ${total}`;
    const track = document.createElement('div');
    track.className = 'quiz-track';
    track.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) {
      const segment = document.createElement('span');
      segment.classList.toggle('is-current', i <= step);
      track.append(segment);
    }
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'quiz-question';
    const legend = document.createElement('legend');
    legend.textContent = question.question;
    fieldset.append(legend);
    for (const option of question.options) {
      const label = document.createElement('label');
      label.className = 'quiz-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = question.id;
      input.value = option.value;
      input.checked = answers[question.id] === option.value;
      input.addEventListener('change', () => { answers[question.id] = option.value; notify('', false, '#gift-save-status'); });
      const text = document.createElement('span');
      text.textContent = option.label;
      label.append(input, text);
      fieldset.append(label);
    }
    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'quiz-previous';
    previous.textContent = daySix.previousLabel;
    previous.hidden = step === 0;
    previous.addEventListener('click', () => { if (!busy && step > 0) { step--; renderStep(); } });
    if (step === 0) content.append(wager);
    if (giftState.days['6'].variables.quizWager) {
      const practice = document.createElement('p');
      practice.className = 'quiz-practice';
      practice.textContent = 'Modo práctica: este resultado no cambia quién paga la cancha. 🍿';
      content.append(practice);
    }
    content.append(progress, track, fieldset, previous);
    document.querySelector('#keep').textContent = `${step === total - 1 ? daySix.submitLabel : daySix.nextLabel} ♡`;
  }
  quizAdvance = async () => {
    if (showingResult) { dialog.close(); return; }
    const question = daySix.questions[step];
    if (!answers[question.id]) {
      notify('Elige una respuesta para seguir, Reina. 😏', true, '#gift-save-status');
      content.querySelector('input')?.focus();
      return;
    }
    if (step < total - 1) { step++; renderStep(); return; }
    busy = true;
    const keep = document.querySelector('#keep');
    keep.disabled = true;
    const controls = [...content.querySelectorAll('button,input')];
    for (const control of controls) control.disabled = true;
    try {
      await updateGift(6, {variables:{quizAnswers:answers}});
      showResult();
    } catch (error) {
      if (error.dayStatus) { dialog.close(); showGuardian(6, error.dayStatus); }
      else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
      else notify(error.message, true, '#gift-save-status');
    } finally { busy = false; keep.disabled = false; for (const control of controls) control.disabled = false; }
  };
  const savedAnswers = giftState.days['6'].variables.quizAnswers;
  const matchesCurrentQuiz = savedAnswers && Object.keys(savedAnswers).length === total &&
    daySix.questions.every(question => question.options.some(option => option.value === savedAnswers[question.id]));
  if (giftState.days['6'].variables.quizCompleted && matchesCurrentQuiz && giftState.days['6'].variables.quizWager) showResult(); else renderStep();
}
function buildReminder(content, reminder) {
  const paper = document.createElement('article');
  paper.className = 'reminder-paper';
  const eyebrow = document.createElement('p');
  eyebrow.className = 'reminder-eyebrow';
  eyebrow.textContent = reminder.eyebrow;
  const greeting = document.createElement('h3');
  greeting.className = 'reminder-greeting';
  greeting.textContent = reminder.greeting;
  const message = document.createElement('div');
  message.className = 'reminder-message';
  if (typeof reminder.message === 'string' && reminder.message.trim()) {
    for (const paragraph of reminder.message.trim().split(/\n\s*\n/)) {
      const text = document.createElement('p');
      text.textContent = paragraph;
      message.append(text);
    }
  } else {
    const pending = document.createElement('p');
    pending.className = 'reminder-pending';
    pending.textContent = 'Mensaje pendiente';
    const lines = document.createElement('div');
    lines.className = 'reminder-lines';
    lines.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i++) lines.append(document.createElement('span'));
    message.append(pending, lines);
  }
  const mark = document.createElement('span');
  mark.className = 'reminder-mark';
  mark.textContent = '♡';
  mark.setAttribute('aria-hidden', 'true');
  paper.append(eyebrow, greeting, message, mark);
  content.append(paper);
}
function buildPortrait(content, portrait) {
  const figure = document.createElement('figure');
  figure.className = 'portrait-card';
  const image = document.createElement('img');
  image.src = portrait.image.src;
  image.alt = portrait.image.alt;
  image.width = portrait.image.width;
  image.height = portrait.image.height;
  const caption = document.createElement('figcaption');
  caption.textContent = portrait.caption;
  figure.append(image,caption);
  const download = document.createElement('a');
  download.className = 'primary portrait-download';
  download.href = portrait.image.src;
  download.download = portrait.downloadName;
  download.textContent = portrait.downloadLabel;
  download.setAttribute('aria-label',`${portrait.downloadLabel}: Reina, Chester y Coco, en PNG`);
  const note = document.createElement('p');
  note.className = 'portrait-note';
  note.textContent = portrait.note;
  content.append(figure,download,note);
}
function buildSimpleTicket(content, ticket) {
  const card = document.createElement('article');
  card.className = 'beso-ticket';
  const main = document.createElement('div');
  main.className = 'beso-ticket-main';
  const flower = document.createElement('span');
  flower.className = 'beso-ticket-flower';
  flower.textContent = '✿';
  flower.setAttribute('aria-hidden','true');
  const heading = document.createElement('h3');
  heading.textContent = ticket.title;
  const redeem = document.createElement('p');
  redeem.className = 'beso-ticket-redeem';
  redeem.textContent = ticket.redeem;
  const stub = document.createElement('div');
  stub.className = 'beso-ticket-stub';
  const usage = document.createElement('p');
  usage.textContent = ticket.usage;
  main.append(flower,heading);
  if (ticket.invitation) {
    const invitation = document.createElement('p');
    invitation.className = 'beso-ticket-invitation';
    invitation.textContent = ticket.invitation;
    main.append(invitation);
  }
  main.append(redeem);
  stub.append(usage);
  card.append(main,stub);
  content.append(card);
}
async function showDay(day) {
  if (busy || dialog.open || guardian.open) return;
  selected = day;
  const state = schedule.status(day, now());
  if (state === 'future') { showGuardian(day, state); return; }
  busy = true;
  try {
  if (!giftState && !await loadState()) return;
  if (day === 1 && !dayOne) dayOne = await api('/content/day-01.json');
  if (day === 2 && !dayTwo) dayTwo = await api('/content/day-02.json');
  if (day === 3 && !dayThree) dayThree = await api('/content/day-03.json');
  if (day === 4 && !dayFour) dayFour = await api('/content/day-04.json');
  if (day === 5 && !dayFive) dayFive = await api('/content/day-05.json');
  if (day === 6 && !daySix) daySix = await api('/content/day-06.json');
  if (day === 7 && !daySeven) daySeven = await api('/content/day-07.json');
  if (day === 8 && !dayEight) dayEight = await api('/content/day-08.json');
  if (day === 9 && !dayNine) dayNine = await api('/content/day-09.json');
  if (day === 10 && !dayTen) dayTen = await api('/content/day-10.json');
  if (day === 11 && !dayEleven) dayEleven = await api('/content/day-11.json');
  if (day === 12 && !dayTwelve) dayTwelve = await api('/content/day-12.json');
  if (day === 13 && !dayThirteen) dayThirteen = await api('/content/day-13.json');
  if (day === 14 && !dayFourteen) dayFourteen = await api('/content/day-14.json');
  if (day === 15 && !dayFifteen) dayFifteen = await api('/content/day-15.json');
  if (day === 16 && !daySixteen) daySixteen = await api('/content/day-16.json');
  if (day === 17 && !daySeventeen) daySeventeen = await api('/content/day-17.json');
  if (day === 18 && !dayEighteen) dayEighteen = await api('/content/day-18.json');
  if (day === 19 && !dayNineteen) dayNineteen = await api('/content/day-19.json');
  if (day === 20 && !dayTwenty) dayTwenty = await api('/content/day-20.json');
  if (day === 21 && !dayTwentyOne) dayTwentyOne = await api('/content/day-21.json');
  if (day === 22 && !dayTwentyTwo) dayTwentyTwo = await api('/content/day-22.json');
  if (day === 23 && !dayTwentyThree) dayTwentyThree = await api('/content/day-23.json');
  if (day === 24 && !dayTwentyFour) dayTwentyFour = await api('/content/day-24.json');
  await updateGift(day, {opened:true});
  notify();
  notify('', false, '#gift-save-status');
  document.querySelector('#dialog-day').textContent = `DÍA ${String(day).padStart(2, '0')} · DICIEMBRE`;
  document.querySelector('#dialog-title').textContent = day === 1 ? dayOne.title : day === 2 ? dayTwo.title : day === 3 ? dayThree.title : day === 4 ? dayFour.title : day === 5 ? dayFive.title : day === 6 ? daySix.title : day === 7 ? daySeven.title : day === 8 ? dayEight.title : day === 9 ? dayNine.title : day === 10 ? dayTen.title : day === 11 ? dayEleven.title : day === 12 ? dayTwelve.title : day === 13 ? dayThirteen.title : day === 14 ? dayFourteen.title : day === 15 ? dayFifteen.title : day === 16 ? daySixteen.title : day === 17 ? daySeventeen.title : day === 18 ? dayEighteen.title : day === 19 ? dayNineteen.title : day === 20 ? dayTwenty.title : day === 21 ? dayTwentyOne.title : day === 22 ? dayTwentyTwo.title : day === 23 ? dayTwentyThree.title : themes[day - 1][0];
  document.querySelector('#dialog-copy').textContent = [1, 3, 7, 16, 19, 21, 22].includes(day) ? '' : day === 2 ? dayTwo.intro : day === 4 ? dayFour.intro : day === 5 ? dayFive.intro : day === 6 ? daySix.intro : day === 8 ? dayEight.intro : day === 9 ? dayNine.intro : day === 10 ? dayTen.intro : day === 11 ? dayEleven.intro : day === 12 ? dayTwelve.intro : day === 13 ? dayThirteen.intro : day === 14 ? dayFourteen.intro : day === 15 ? dayFifteen.intro : day === 17 ? daySeventeen.intro : day === 18 ? dayEighteen.intro : day === 20 ? dayTwenty.intro : day === 23 ? dayTwentyThree.intro : themes[day - 1][1];
  dialog.classList.toggle('letter-dialog', [1, 3, 7].includes(day));
  dialog.classList.toggle('notes-dialog', day === 2);
  dialog.classList.toggle('date-dialog', day === 4);
  dialog.classList.toggle('coupons-dialog', day === 5);
  dialog.classList.toggle('quiz-dialog', day === 6);
  dialog.classList.toggle('mystery-dialog', day === 8);
  dialog.classList.toggle('scratch-dialog', day === 9);
  dialog.classList.toggle('puzzle-dialog', day === 10);
  dialog.classList.toggle('phrases-dialog', day === 11);
  dialog.classList.toggle('reminder-dialog', day === 12);
  dialog.classList.toggle('story-dialog', day === 13);
  dialog.classList.toggle('questions-dialog', day === 14);
  dialog.classList.toggle('portrait-dialog', day === 15);
  dialog.classList.toggle('ticket-dialog', [16,21,22].includes(day));
  dialog.classList.toggle('outing-ticket-dialog', day === 21);
  dialog.classList.toggle('skincare-ticket-dialog', day === 22);
  dialog.classList.toggle('dog-chat-dialog', day === 17);
  dialog.classList.toggle('lunares-dialog', day === 18);
  dialog.classList.toggle('celeste-dialog', day === 19);
  dialog.classList.toggle('hug-dialog', day === 20);
  dialog.classList.toggle('reflection-dialog', day === 23);
  dialog.classList.toggle('finale-dialog', day === 24);
  if (day === 24) {
    document.querySelector('#dialog-title').textContent = dayTwentyFour.title;
    document.querySelector('#dialog-copy').textContent = dayTwentyFour.intro;
  }
  const content = document.querySelector('#gift-content');
  content.replaceChildren();
  if (day === 1) {
    const paper = document.createElement('article');
    paper.className = 'letter-paper';
    for (const [text, className] of [[dayOne.greeting, 'letter-greeting'], ...dayOne.paragraphs.map(text => [text, ''])]) {
      const p = document.createElement('p');
      p.textContent = text;
      p.className = className;
      paper.append(p);
    }
    const memory = document.createElement('section');
    memory.className = 'memory-question';
    const photo = document.createElement('img');
    photo.src = dayOne.memory.image;
    photo.alt = dayOne.memory.alt;
    photo.width = 600;
    photo.height = 600;
    const question = document.createElement('h3');
    question.textContent = dayOne.memory.question;
    const label = document.createElement('label');
    label.htmlFor = 'memory-answer';
    label.textContent = dayOne.memory.label;
    const answer = document.createElement('textarea');
    answer.id = 'memory-answer';
    answer.name = 'memoryAnswer';
    answer.rows = 4;
    answer.required = true;
    answer.maxLength = 2000;
    answer.placeholder = dayOne.memory.placeholder;
    answer.value = giftState.days['1'].variables.memoryAnswer ?? '';
    answer.setAttribute('aria-describedby', 'memory-help gift-save-status');
    answer.addEventListener('input', () => {
      answer.setCustomValidity('');
      document.querySelector('#keep').textContent = `${dayOne.buttonLabel} ♡`;
    });
    const help = document.createElement('p');
    help.id = 'memory-help';
    help.className = 'memory-help';
    help.textContent = dayOne.memory.requiredMessage;
    memory.append(photo, question, label, answer, help);
    paper.append(memory);
    const signature = document.createElement('p');
    signature.className = 'letter-signature';
    signature.textContent = dayOne.signature;
    paper.append(signature);
    content.append(paper);
  } else if (day === 2) {
    buildNotes(content);
  } else if (day === 3 || day === 7) {
    const letter = day === 3 ? dayThree : daySeven;
    if (letter.photo) {
      const figure = document.createElement('figure');
      figure.className = 'travel-photo';
      const photo = document.createElement('img');
      photo.src = letter.photo.src;
      photo.alt = letter.photo.alt;
      const caption = document.createElement('figcaption');
      caption.textContent = letter.photo.caption;
      figure.append(photo, caption);
      content.append(figure);
    }
    const paper = document.createElement('article');
    paper.className = 'letter-paper';
    for (const [text, className] of [[letter.greeting, 'letter-greeting'], ...letter.paragraphs.map(text => [text, ''])]) {
      const p = document.createElement('p');
      p.textContent = text;
      p.className = className;
      paper.append(p);
    }
    content.append(paper);
  } else if (day === 4) {
    buildDatePlan(content);
  } else if (day === 5) {
    buildCoupons(content);
  } else if (day === 6) {
    buildQuiz(content);
  } else if (day === 8) {
    mysteryCheck = globalThis.buildGirasolMystery(content, dayEight, {
      getState:() => giftState.days['8'].variables,
      report:(message, error = false) => notify(message, error, '#gift-save-status'),
      close:() => dialog.close(),
      save:async variables => {
        busy = true;
        try { await updateGift(8, {variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(8, error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          else if (error.code === 'MYSTERY_ATTEMPTS_EXHAUSTED') { await loadState({silent:true}); throw error; }
          else throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 9) {
    scratchCleanup = globalThis.buildGirasolScratch(content, dayNine, {
      getRevealed:() => giftState.days['9'].variables.revealedAdmiration ?? [],
      report:(message, error = false) => notify(message, error, '#gift-save-status'),
      onProgress:(count, total) => { document.querySelector('#keep').textContent = count === total ? 'Volver al jardín ♡' : 'Seguir después ♡'; },
      save:async id => {
        busy = true;
        try { await updateGift(9, {variables:{revealedAdmiration:[id]}}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(9, error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 10) {
    puzzleCleanup = globalThis.buildGirasolPuzzle(content, dayTen, {
      getState:() => giftState.days['10'].variables,
      report:(message, error = false) => notify(message, error, '#gift-save-status'),
      onProgress:solved => { document.querySelector('#keep').textContent = solved ? 'Volver al jardín ♡' : 'Seguir después ♡'; },
      save:async variables => {
        busy = true;
        try { await updateGift(10, {variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(10, error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 11) {
    rankingControls = globalThis.buildGirasolPhraseRanking(content, dayEleven, {
      getState:() => giftState.days['11'].variables,
      report:(message, error = false) => notify(message, error, '#gift-save-status'),
      close:() => dialog.close(),
      save:async variables => {
        busy = true;
        try { await updateGift(11, {variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(11, error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 12) {
    buildReminder(content, dayTwelve);
  } else if (day === 13) {
    storyControls = globalThis.buildGirasolStory(content, dayThirteen, {
      getState:() => giftState.days['13'].variables,
      report:(message, error = false) => notify(message, error, '#gift-save-status'),
      close:() => dialog.close(),
      save:async variables => {
        busy = true;
        try { await updateGift(13, {variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(13, error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 14) {
    questionControls = globalThis.buildGirasolQuestions(content, dayFourteen, {
      getState:() => giftState.days['14'].variables,
      report:(message,error = false) => notify(message,error,'#gift-save-status'),
      close:() => dialog.close(),
      save:async variables => {
        busy = true;
        try { await updateGift(14,{variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(14,error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 15) {
    buildPortrait(content,dayFifteen);
  } else if ([16,21,22].includes(day)) {
    buildSimpleTicket(content,day === 16 ? daySixteen : day === 21 ? dayTwentyOne : dayTwentyTwo);
  } else if (day === 17) {
    dogChatControls = globalThis.buildGirasolDogChat(content,daySeventeen,{
      getState:() => giftState.days['17'].variables,
      report:(message,error = false) => notify(message,error,'#gift-save-status'),
      save:async variables => {
        busy = true;
        try { await updateGift(17,{variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(17,error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 18) {
    lunaresControls = globalThis.buildGirasolLunares(content,dayEighteen);
  } else if (day === 19) {
    const sky = document.createElement('section');
    sky.className = 'celeste-sky';
    for (let index = 0; index < 3; index++) {
      const cloud = document.createElement('span');
      cloud.className = 'celeste-cloud';
      cloud.setAttribute('aria-hidden','true');
      sky.append(cloud);
    }
    const quote = document.createElement('blockquote');
    quote.className = 'celeste-quote';
    const text = document.createElement('p');
    text.append(document.createTextNode(dayNineteen.lead + ' '));
    const ending = document.createElement('strong');
    ending.textContent = dayNineteen.ending;
    text.append(ending);
    const heart = document.createElement('span');
    heart.className = 'celeste-heart';
    heart.textContent = '♡';
    heart.setAttribute('aria-hidden','true');
    quote.append(text,heart);
    sky.append(quote);
    content.append(sky);
  } else if (day === 20) {
    hugControls = globalThis.buildGirasolHug(content,dayTwenty,{
      getState:() => giftState.days['20'].variables,
      report:(message,error = false) => notify(message,error,'#gift-save-status'),
      save:async variables => {
        busy = true;
        try { await updateGift(20,{variables}); }
        catch (error) {
          if (error.dayStatus) { dialog.close(); showGuardian(20,error.dayStatus); }
          else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
          throw error;
        } finally { busy = false; }
      }
    });
  } else if (day === 23) {
    reflectionControls = globalThis.buildGirasolReflection(content,dayTwentyThree,{
      getState:() => giftState.days['23'].variables,
      report:(message,error = false) => notify(message,error,'#gift-save-status'),
      close:() => dialog.close(),
      save:async variables => {
        busy = true;
        try { await updateGift(23,{variables}); }
        finally { busy = false; }
      }
    });
  } else if (day === 24) {
    finaleControls = globalThis.buildGirasolFinale(content,dayTwentyFour,{
      getState:() => giftState.days['24'].variables,
      report:(message,error = false) => notify(message,error,'#gift-save-status'),
      save:async variables => {
        busy = true;
        try { await updateGift(24,{variables}); }
        finally { busy = false; }
      }
    });
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.innerHTML = '<span aria-hidden="true">♡</span><p>Aquí florecerá tu sorpresa</p><small>Un espacio para tu carta, foto, canción o recuerdo.</small>';
    content.append(placeholder);
  }
  if (![2, 4, 6, 8, 9, 10, 11, 13, 14, 17].includes(day)) document.querySelector('#keep').textContent = day === 1
    ? hasMemoryAnswer() ? 'Volver al jardín ♡' : `${dayOne.buttonLabel} ♡`
    : day === 3 ? `${dayThree.buttonLabel} ♡` : day === 5 ? `${dayFive.buttonLabel} ♡` : day === 7 ? `${daySeven.buttonLabel} ♡` : 'Volver al jardín ♡';
  document.querySelector('#gift-foot').textContent = day === 1 ? 'el primero de muchos pequeños detalles' : day === 2 ? 'cinco por hoy, muchas más por descubrir' : day === 3 ? dayThree.footnote : day === 4 ? dayFour.footnote : day === 5 ? dayFive.footnote : day === 6 ? daySix.footnote : day === 7 ? daySeven.footnote : day === 8 ? dayEight.footnote : day === 9 ? dayNine.footnote : day === 10 ? dayTen.footnote : day === 11 ? dayEleven.footnote : day === 12 ? dayTwelve.footnote : day === 13 ? dayThirteen.footnote : day === 14 ? dayFourteen.footnote : day === 15 ? dayFifteen.footnote : [16,21,22].includes(day) ? '' : day === 17 ? daySeventeen.footnote : day === 18 ? dayEighteen.footnote : day === 19 ? dayNineteen.footnote : day === 20 ? dayTwenty.footnote : day === 23 ? dayTwentyThree.footnote : 'un detalle pensado para ti';
  if (day === 1 && hasMemoryAnswer()) notify(dayOne.savedMessage, false, '#gift-save-status');
  if (day === 24) document.querySelector('#gift-foot').textContent = dayTwentyFour.footnote;
  dialog.showModal();
  } catch (error) {
    if (error.code === 'DAY_ONE_ANSWER_REQUIRED') showMemoryReminder();
    else if (error.dayStatus) showGuardian(day, error.dayStatus);
    else notify(error.message, true);
  } finally { busy = false; }
}
function closeOnBackdrop(event) {
  const modal = event.currentTarget;
  if (event.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
    if (modal === dialog && selected === 23 && reflectionControls) { void reflectionControls.close(); return; }
    modal.close();
  }
}
for (const modal of [dialog, guardian]) {
  modal.addEventListener('click', closeOnBackdrop);
  modal.addEventListener('close', () => {
    if (modal === dialog) {
      scratchCleanup?.(); scratchCleanup = undefined;
      puzzleCleanup?.(); puzzleCleanup = undefined;
      rankingControls?.dispose(); rankingControls = undefined;
      storyControls?.dispose(); storyControls = undefined;
      questionControls?.dispose(); questionControls = undefined;
      dogChatControls?.dispose(); dogChatControls = undefined;
      lunaresControls?.dispose(); lunaresControls = undefined;
      hugControls?.dispose(); hugControls = undefined;
      reflectionControls?.dispose(); reflectionControls = undefined;
      finaleControls?.dispose(); finaleControls = undefined;
    }
    if (!dialog.open && !guardian.open) grid.querySelector(`[data-day="${selected}"]`)?.focus();
  });
}
document.querySelector('#close-dialog').addEventListener('click', () => {
  if (selected === 23 && reflectionControls) { void reflectionControls.close(); return; }
  dialog.close();
});
dialog.addEventListener('cancel',event => {
  if (selected === 23 && reflectionControls) { event.preventDefault(); void reflectionControls.close(); }
});
document.querySelector('#close-guardian').addEventListener('click', () => guardian.close());
document.querySelector('#wait-guardian').addEventListener('click', () => {
  const action = guardian.dataset.action;
  guardian.close();
  if (action === 'answer') showDay(1);
});
document.querySelector('#keep').addEventListener('click', async () => {
  if (busy) return;
  const state = schedule.status(selected, now());
  if (state === 'future') { dialog.close(); showGuardian(selected, state); render(); return; }
  if (selected === 4) { await saveDatePlan(); return; }
  if (selected === 6) { await quizAdvance(); return; }
  if (selected === 8) { mysteryCheck(); return; }
  if (selected === 11) { await rankingControls.save(); return; }
  if (selected === 13) { await storyControls.advance(); return; }
  if (selected === 14) { await questionControls.save(); return; }
  if (selected !== 1) { dialog.close(); return; }
  const answer = document.querySelector('#memory-answer');
  const text = answer.value.trim();
  answer.setCustomValidity(text ? '' : 'Escribe tu respuesta incorrecta antes de continuar, Reina. 😏');
  if (!answer.reportValidity()) return;
  if (hasMemoryAnswer() && text === giftState.days['1'].variables.memoryAnswer.trim()) { dialog.close(); return; }
  busy = true;
  const button = document.querySelector('#keep');
  button.disabled = true;
  try {
    await updateGift(1, {variables:{letterKept:true, memoryAnswer:text}});
    notify(dayOne.savedMessage, false, '#gift-save-status');
    button.textContent = 'Volver al jardín ♡';
  } catch (error) {
    if (error.dayStatus) { dialog.close(); showGuardian(selected, error.dayStatus); }
    else notify(error.message, true, '#gift-save-status');
  } finally { busy = false; button.disabled = false; }
});
document.querySelector('#complete-day').addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  document.querySelector('#complete-day').disabled = true;
  try {
    await updateGift(selected, {variables:{taskCompleted:true}});
    notify('Tarea cumplida y guardada. ✓', false, '#gift-save-status');
  } catch (error) {
    if (error.dayStatus) { dialog.close(); showGuardian(selected, error.dayStatus); }
    else if (error.code === 'DAY_ONE_ANSWER_REQUIRED') { dialog.close(); showMemoryReminder(); }
    else notify(error.message, true, '#gift-save-status');
  } finally { busy = false; syncTaskButton(); }
});
document.querySelector('#refresh-state').addEventListener('click', async () => {
  if (await loadState()) notify('Tu jardín está al día. 🌻');
});
function refreshDate() {
  // Las sorpresas anteriores permanecen disponibles después de medianoche.
  if (dialog.open && schedule.status(selected, now()) === 'future') {
    dialog.close();
    showGuardian(selected, schedule.status(selected, now()));
  }
  render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDate(); });
setInterval(refreshDate, 30000);
render();
loadState({silent:true});
