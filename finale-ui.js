globalThis.buildGirasolFinale = function(content, definition, {getState, save, report}) {
  let disposed = false, saving = false;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const root = element('section', '', 'finale-gift');
  const envelope = element('button', '', 'finale-envelope');
  envelope.type = 'button';
  envelope.setAttribute('aria-label', definition.openLabel);
  envelope.setAttribute('aria-controls', 'finale-letter');
  const face = element('span', '', 'finale-envelope-face');
  face.setAttribute('aria-hidden', 'true');
  face.append(element('span', '24 · XII', 'finale-stamp'), element('span', '✿', 'finale-seal'),
    element('span', definition.envelopeTo, 'finale-address'), element('span', definition.envelopeFrom, 'finale-sender'));
  const action = element('span', definition.openLabel, 'finale-open-label');
  envelope.append(face, action);
  const hint = element('p', definition.instruction, 'finale-hint');
  const letter = element('article', '', 'finale-letter');
  letter.id = 'finale-letter';
  letter.setAttribute('aria-labelledby', 'finale-greeting');
  const heading = element('h3', definition.greeting, 'finale-greeting');
  heading.id = 'finale-greeting';
  heading.tabIndex = -1;
  letter.append(element('p', definition.eyebrow, 'finale-eyebrow'), heading);
  for (const text of definition.paragraphs) letter.append(element('p', text, 'finale-paragraph'));
  letter.append(element('blockquote', definition.closing, 'finale-closing'), element('p', definition.signature, 'finale-signature'));
  const saved = element('p', definition.savedMessage, 'finale-saved');
  const rewrap = element('button', definition.rewrapLabel, 'finale-rewrap');
  rewrap.type = 'button';
  root.append(envelope, hint, letter, saved, rewrap);
  content.append(root);

  function render(open) {
    envelope.hidden = open;
    hint.hidden = open;
    letter.hidden = !open;
    saved.hidden = !open;
    rewrap.hidden = !open;
    envelope.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-open', open);
  }
  envelope.addEventListener('click', async () => {
    if (saving || disposed) return;
    saving = true;
    envelope.disabled = true;
    envelope.setAttribute('aria-busy', 'true');
    action.textContent = 'Abriendo tu carta…';
    report('');
    try {
      const state = getState();
      if (state.christmasLetterRead !== true || state.taskCompleted !== true) {
        await save({christmasLetterRead:true, taskCompleted:true});
      }
      if (!disposed) {
        render(true);
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'nearest', behavior:'auto'});
      }
    } catch (error) {
      if (!disposed) report(error.message, true);
    } finally {
      saving = false;
      if (!disposed) {
        envelope.disabled = false;
        envelope.removeAttribute('aria-busy');
        action.textContent = definition.openLabel;
      }
    }
  });
  rewrap.addEventListener('click', () => {
    render(false);
    envelope.focus({preventScroll:true});
    envelope.scrollIntoView({block:'nearest', behavior:'auto'});
  });
  render(getState().christmasLetterRead === true);
  return {dispose() { disposed = true; }};
};
