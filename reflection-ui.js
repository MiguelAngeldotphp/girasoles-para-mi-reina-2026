globalThis.buildGirasolReflection = function(content, definition, {getState,save,report,close}) {
  let disposed = false, timer, activeSave, dirty = {};
  const initial = getState().yearReflection ?? {};
  function element(tag,text,className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const form = element('form','','reflection-paper');
  const help = element('p',definition.help,'reflection-help');
  help.id = 'reflection-help';
  form.append(help);
  for (const field of definition.fields) {
    const group = element('section','','reflection-field');
    const label = element('label',field.label);
    label.htmlFor = `reflection-${field.id}`;
    const hint = element('p',field.hint,'reflection-hint');
    hint.id = `reflection-${field.id}-hint`;
    const input = element('textarea');
    input.id = label.htmlFor;
    input.name = field.id;
    input.rows = 7;
    input.maxLength = definition.maxLength;
    input.placeholder = field.placeholder;
    input.value = initial[field.id] ?? '';
    input.setAttribute('aria-describedby',`${hint.id} reflection-help`);
    input.addEventListener('input',() => changed(field.id,input.value));
    group.append(label,hint,input);
    form.append(group);
  }
  const rating = element('fieldset','','reflection-rating');
  const legend = element('legend',definition.ratingLabel);
  const ratingHelp = element('p',definition.ratingHelp,'reflection-hint');
  ratingHelp.id = 'reflection-rating-help';
  rating.setAttribute('aria-describedby',ratingHelp.id);
  const choices = element('div','','reflection-rating-options');
  for (let score = 1; score <= 10; score++) {
    const label = element('label','','reflection-score');
    const input = element('input');
    input.type = 'radio';
    input.name = 'yearRating';
    input.value = String(score);
    input.checked = initial.rating === score;
    input.setAttribute('aria-label',`${score} de 10`);
    input.addEventListener('change',() => { if (input.checked) changed('rating',score); });
    label.append(input,element('span',String(score)));
    choices.append(label);
  }
  rating.append(legend,ratingHelp,choices);
  const status = element('p','','reflection-status');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  const actions = element('div','','reflection-actions');
  const saveButton = element('button',definition.saveLabel,'reflection-save');
  saveButton.type = 'submit';
  const exit = element('button','Volver al jardín ♡','reflection-exit');
  exit.type = 'button';
  actions.append(saveButton,exit);
  form.append(rating,status,actions);
  content.append(form);
  function savedMessage() {
    const state = getState();
    return state.yearReflectionComplete ? 'Tus palabras quedaron guardadas. Puedes volver a ellas cuando quieras. ♡' :
      state.yearReflectionSavedAt ? 'Borrador guardado. Puedes seguir escribiendo cuando quieras. ♡' : '';
  }
  status.textContent = savedMessage();
  function changed(key,value) {
    dirty[key] = value;
    clearTimeout(timer);
    report('');
    status.textContent = 'Escribiendo…';
    timer = setTimeout(() => { void saveDraft(); },900);
  }
  function saveDraft() {
    if (activeSave) return activeSave;
    clearTimeout(timer);
    if (!Object.keys(dirty).length) {
      status.textContent = savedMessage();
      return Promise.resolve(true);
    }
    saveButton.disabled = true;
    saveButton.textContent = 'Guardando…';
    exit.disabled = true;
    report('');
    activeSave = (async () => {
      while (Object.keys(dirty).length) {
        const changes = dirty;
        dirty = {};
        if (!disposed) status.textContent = 'Guardando tus palabras…';
        try { await save({yearReflection:changes}); }
        catch (error) {
          dirty = {...changes,...dirty};
          clearTimeout(timer);
          if (!disposed) {
            status.textContent = 'Tu texto sigue aquí. Pulsa «Guardar mis palabras» para intentarlo otra vez.';
            report(error.message,true);
          }
          return false;
        }
      }
      clearTimeout(timer);
      if (!disposed) status.textContent = savedMessage();
      return true;
    })().finally(() => {
      activeSave = undefined;
      if (!disposed) {
        saveButton.disabled = false;
        saveButton.textContent = definition.saveLabel;
        exit.disabled = false;
      }
    });
    return activeSave;
  }
  async function leave() {
    if (await saveDraft() && !disposed) close();
  }
  function beforeUnload(event) {
    if (activeSave || Object.keys(dirty).length) { event.preventDefault(); event.returnValue = ''; }
  }
  window.addEventListener('beforeunload',beforeUnload);
  form.addEventListener('submit',event => { event.preventDefault(); void saveDraft(); });
  exit.addEventListener('click',() => { void leave(); });
  return {save:saveDraft,close:leave,dispose:() => {
    disposed = true;
    clearTimeout(timer);
    window.removeEventListener('beforeunload',beforeUnload);
  }};
};
