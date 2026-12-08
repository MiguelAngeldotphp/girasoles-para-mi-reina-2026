globalThis.buildGirasolStory = function(content, definition, {getState, save, report, close}) {
  let pending = false, disposed = false;
  const engine = globalThis.GirasolStory, fields = new Map();
  const keep = document.querySelector('#keep');
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function currentStory() {
    const state = getState();
    try { return state.storyVariant ? engine.compose(definition, state.storyAnswers, state.storyVariant) : null; }
    catch { return null; }
  }
  const inputs = element('details', '', 'story-inputs');
  inputs.open = !currentStory();
  inputs.append(element('summary', 'Mis cinco respuestas'));
  const form = element('form', '', 'story-form');
  form.append(element('p', definition.instructions, 'story-instructions'));
  for (const question of definition.questions) {
    const field = element('div', '', 'story-field');
    const label = element('label', question.label);
    label.htmlFor = `story-${question.id}`;
    const input = document.createElement('input');
    input.type = 'text';
    input.id = label.htmlFor;
    input.name = question.id;
    input.required = true;
    input.maxLength = question.maxLength;
    input.placeholder = question.placeholder;
    input.value = getState().storyAnswers?.[question.id] ?? '';
    input.addEventListener('input', () => { input.setCustomValidity(''); report(''); syncControls(); });
    fields.set(question.id, input);
    field.append(label, input);
    form.append(field);
  }
  form.append(element('p', 'Al crear la historia se guardan tus respuestas. Puedes cambiarlas y crear otra cuando quieras.', 'story-form-help'));
  form.addEventListener('submit', event => { event.preventDefault(); generate(false); });
  inputs.append(form);
  const result = element('article', '', 'story-paper');
  const actions = element('div', '', 'story-actions');
  const another = element('button', 'Probar otra versión');
  another.type = 'button';
  another.addEventListener('click', () => generate(true));
  const favorite = element('button', 'Guardar como favorita ♡');
  favorite.type = 'button';
  favorite.addEventListener('click', () => persist({storyAction:'favorite'}));
  actions.append(another, favorite);
  const favoriteDetails = element('details', '', 'story-favorite');
  favoriteDetails.append(element('summary', 'Volver a leer mi favorita ♡'));
  const favoritePaper = element('article');
  favoriteDetails.append(favoritePaper);
  content.append(inputs, result, actions, favoriteDetails);

  function answers() { return Object.fromEntries([...fields].map(([id, input]) => [id, input.value.trim()])); }
  function dirty() {
    const state = getState();
    return !currentStory() || [...fields].some(([id, input]) => input.value.trim() !== state.storyAnswers?.[id]);
  }
  function isFavorite() {
    const state = getState(), saved = state.storyFavorite;
    return saved && saved.variantId === state.storyVariant && definition.questions.every(question => saved.answers[question.id] === state.storyAnswers?.[question.id]);
  }
  function syncControls() {
    if (disposed) return;
    const story = currentStory(), changed = dirty();
    for (const input of fields.values()) input.disabled = pending;
    keep.disabled = pending;
    keep.textContent = !story ? 'Crear nuestra historia ♡' : changed ? 'Crear historia con mis cambios ♡' : 'Volver al jardín ♡';
    actions.hidden = !story;
    another.disabled = pending || changed;
    favorite.disabled = pending || changed || Boolean(isFavorite());
    favorite.textContent = isFavorite() ? '♥ Favorita guardada' : 'Guardar como favorita ♡';
  }
  function fillStory(target, story, version) {
    target.replaceChildren();
    if (version) target.append(element('p', version, 'story-version'));
    target.append(element('h3', story.title));
    for (const paragraph of story.paragraphs) target.append(element('p', paragraph, 'story-paragraph'));
  }
  function render() {
    if (disposed) return;
    const story = currentStory(), saved = getState().storyFavorite;
    result.hidden = !story;
    if (story) fillStory(result, story, `VERSIÓN ${definition.variants.findIndex(variant => variant.id === story.variantId) + 1} DE ${definition.variants.length}`);
    favoriteDetails.hidden = !saved;
    if (saved) fillStory(favoritePaper, saved, 'TU HISTORIA FAVORITA');
    syncControls();
  }
  async function persist(variables) {
    if (pending || disposed) return;
    pending = true;
    syncControls();
    try {
      await save(variables);
      if (!disposed) {
        inputs.open = false;
        report(variables.storyAction === 'favorite' ? definition.favoriteMessage : definition.generatedMessage);
      }
    } catch (error) {
      if (!disposed) report(error.message, true);
    } finally {
      pending = false;
      render();
    }
  }
  async function generate(next) {
    if (pending || disposed) return;
    for (const input of fields.values()) input.setCustomValidity(input.value.trim() ? '' : 'Escribe una respuesta para esta parte de nuestra historia.');
    if (![...fields.values()].every(input => input.checkValidity())) {
      inputs.open = true;
      form.reportValidity();
      return;
    }
    const index = definition.variants.findIndex(variant => variant.id === getState().storyVariant);
    const variant = definition.variants[next && index >= 0 ? (index + 1) % definition.variants.length : 0];
    await persist({storyAction:'generate', storyAnswers:answers(), storyVariant:variant.id});
  }
  render();
  return {
    advance:async () => { if (currentStory() && !dirty()) close(); else await generate(false); },
    dispose:() => { disposed = true; keep.disabled = false; }
  };
};
