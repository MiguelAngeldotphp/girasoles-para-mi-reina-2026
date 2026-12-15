globalThis.buildGirasolQuestions = function(content, definition, {getState, save, report, close}) {
  let disposed = false, pending = false, editing = false;
  const keep = document.querySelector('#keep');
  const inputs = [];
  const ticket = document.createElement('article');
  ticket.className = 'questions-ticket';
  const label = document.createElement('p');
  label.className = 'questions-ticket-label';
  label.textContent = definition.ticketLabel;
  const promise = document.createElement('p');
  promise.className = 'questions-promise';
  promise.textContent = definition.promise;
  const form = document.createElement('form');
  form.className = 'questions-form';
  const help = document.createElement('p');
  help.id = 'questions-help';
  help.className = 'questions-help';
  help.textContent = definition.help;
  for (let index = 0; index < definition.questionCount; index++) {
    const field = document.createElement('div');
    field.className = 'questions-field';
    const label = document.createElement('label');
    label.htmlFor = `voucher-question-${index + 1}`;
    label.textContent = definition.labels[index];
    const input = document.createElement('textarea');
    input.id = label.htmlFor;
    input.name = `question${index + 1}`;
    input.rows = 3;
    input.required = true;
    input.maxLength = definition.maxLength;
    input.placeholder = definition.placeholder;
    input.setAttribute('aria-describedby','questions-help gift-save-status');
    input.addEventListener('input', () => { input.setCustomValidity(''); report(''); });
    inputs.push(input);
    field.append(label,input);
    form.append(field);
  }
  form.append(help);
  const saved = document.createElement('section');
  saved.className = 'questions-saved';
  const heading = document.createElement('h3');
  heading.textContent = definition.savedTitle;
  const list = document.createElement('ol');
  list.className = 'questions-list';
  const note = document.createElement('p');
  note.className = 'questions-saved-note';
  note.textContent = definition.savedMessage;
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'questions-edit';
  edit.textContent = definition.editLabel;
  saved.append(heading,list,note,edit);
  ticket.append(label,promise,form,saved);
  content.append(ticket);
  function hasSaved() {
    const state = getState();
    return state.questionVoucherSaved && Array.isArray(state.questionVoucherQuestions) &&
      state.questionVoucherQuestions.length === definition.questionCount &&
      state.questionVoucherQuestions.every(question => typeof question === 'string' && question.trim());
  }
  function sync() {
    if (disposed) return;
    const showSaved = hasSaved() && !editing;
    form.hidden = showSaved;
    saved.hidden = !showSaved;
    keep.textContent = showSaved ? 'Volver al jardín ♡' : `${definition.buttonLabel} ♡`;
    keep.disabled = pending;
    edit.disabled = pending;
    for (const input of inputs) input.disabled = pending;
    if (showSaved) {
      list.replaceChildren();
      for (const question of getState().questionVoucherQuestions) {
        const item = document.createElement('li');
        item.textContent = question;
        list.append(item);
      }
    }
  }
  async function saveQuestions() {
    if (disposed || pending) return;
    if (hasSaved() && !editing) { close(); return; }
    for (const input of inputs) input.setCustomValidity(input.value.trim() ? '' : 'Escribe esta pregunta antes de guardar tu vale, Reina. ♡');
    if (!form.reportValidity()) return;
    const questions = inputs.map(input => input.value.trim());
    pending = true;
    sync();
    try {
      await save({questionVoucherQuestions:questions});
      if (!disposed) {
        editing = false;
        report('');
        sync();
        heading.focus({preventScroll:true});
      }
    } catch (error) { if (!disposed) report(error.message,true); }
    finally { pending = false; sync(); }
  }
  heading.tabIndex = -1;
  edit.addEventListener('click', () => {
    if (pending || disposed) return;
    editing = true;
    inputs.forEach((input,index) => { input.value = getState().questionVoucherQuestions[index]; });
    report('');
    sync();
    inputs[0].focus();
  });
  form.addEventListener('submit', event => { event.preventDefault(); saveQuestions(); });
  inputs.forEach((input,index) => { input.value = getState().questionVoucherQuestions?.[index] ?? ''; });
  sync();
  return {save:saveQuestions,dispose:() => { disposed = true; keep.disabled = false; }};
};
