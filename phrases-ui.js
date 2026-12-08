globalThis.buildGirasolPhraseRanking = function(content, definition, {getState, save, report, close}) {
  let disposed = false, pending = false;
  const ids = definition.phrases.map(phrase => phrase.id);
  const saved = getState();
  const validSaved = Array.isArray(saved.phraseRanking) && saved.phraseRanking.length === ids.length &&
    new Set(saved.phraseRanking).size === ids.length && saved.phraseRanking.every(id => ids.includes(id));
  let order = validSaved ? [...saved.phraseRanking] : [...ids];
  const keep = document.querySelector('#keep');
  const instructions = document.createElement('p');
  instructions.className = 'phrase-instructions';
  instructions.textContent = definition.instructions;
  const form = document.createElement('form');
  form.className = 'phrase-form';
  const list = document.createElement('ol');
  list.className = 'phrase-list';
  list.setAttribute('aria-label', 'Nuestro top 5, del primer al quinto puesto');
  const label = document.createElement('label');
  label.htmlFor = 'extra-phrase';
  label.className = 'phrase-extra-label';
  label.textContent = definition.extraLabel;
  const extra = document.createElement('textarea');
  extra.id = 'extra-phrase';
  extra.name = 'extraPhrase';
  extra.className = 'phrase-extra';
  extra.rows = 2;
  extra.maxLength = 200;
  extra.placeholder = definition.extraPlaceholder;
  extra.value = saved.extraPhrase ?? '';
  extra.setAttribute('aria-describedby', 'extra-phrase-help gift-save-status');
  const help = document.createElement('p');
  help.id = 'extra-phrase-help';
  help.className = 'phrase-extra-help';
  help.textContent = definition.extraHelp;
  form.append(list, label, extra, help);
  content.append(instructions, form);

  function isDirty() {
    const state = getState();
    return !state.phraseRankingSaved || order.some((id, index) => id !== state.phraseRanking?.[index]) ||
      extra.value.trim() !== (state.extraPhrase ?? '');
  }
  function syncButton() {
    if (disposed) return;
    keep.textContent = isDirty() ? `${getState().phraseRankingSaved ? 'Guardar cambios' : definition.buttonLabel} ♡` : 'Volver al jardín ♡';
    keep.disabled = pending;
    extra.disabled = pending;
  }
  function renderList(focusId, direction) {
    if (disposed) return;
    list.replaceChildren();
    let focusButton;
    for (const [index, id] of order.entries()) {
      const phrase = definition.phrases.find(phrase => phrase.id === id);
      const row = document.createElement('li');
      row.className = 'phrase-row';
      const place = document.createElement('span');
      place.className = 'phrase-place';
      place.textContent = String(index + 1);
      place.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'phrase-text';
      text.textContent = phrase.text;
      const arrows = document.createElement('div');
      arrows.className = 'phrase-arrows';
      row.setAttribute('aria-label', `Puesto ${index + 1}: ${phrase.text}`);
      const buttons = [];
      for (const offset of [-1, 1]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'phrase-arrow';
        button.textContent = offset === -1 ? '↑' : '↓';
        button.setAttribute('aria-label', `${offset === -1 ? 'Subir' : 'Bajar'} ${phrase.text}`);
        button.disabled = pending || index + offset < 0 || index + offset >= order.length;
        button.addEventListener('click', () => {
          if (pending) return;
          [order[index], order[index + offset]] = [order[index + offset], order[index]];
          report(`Puesto ${index + offset + 1}: ${phrase.text}. Guarda tu top 5 para conservarlo.`);
          renderList(id, offset);
        });
        buttons.push(button);
        arrows.append(button);
      }
      if (id === focusId) focusButton = buttons[direction === -1 ? 0 : 1].disabled ? buttons.find(button => !button.disabled) : buttons[direction === -1 ? 0 : 1];
      row.append(place, text, arrows);
      list.append(row);
    }
    syncButton();
    focusButton?.focus({preventScroll:true});
  }
  async function saveRanking() {
    if (disposed || pending) return;
    if (!isDirty()) { close(); return; }
    if (!form.reportValidity()) return;
    pending = true;
    renderList();
    try {
      await save({phraseRanking:[...order], extraPhrase:extra.value.trim()});
      if (!disposed) {
        extra.value = getState().extraPhrase;
        report(definition.savedMessage);
      }
    } catch (error) {
      if (!disposed) report(error.message, true);
    } finally {
      pending = false;
      renderList();
    }
  }
  extra.addEventListener('input', () => {
    report('');
    syncButton();
  });
  form.addEventListener('submit', event => { event.preventDefault(); saveRanking(); });
  renderList();
  return {save:saveRanking, dispose:() => { disposed = true; keep.disabled = false; }};
};
