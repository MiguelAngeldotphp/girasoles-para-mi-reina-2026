globalThis.buildGirasolHug = function(content, definition, {getState,save,report}) {
  let disposed = false, frame, startedAt = 0, startProgress = 0, saving = false, activeInput;
  let progress = getState().taskCompleted === true ? 1 : 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function element(tag,text,className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const root = element('section','','hug-gift');
  const stage = element('div','','hug-stage');
  stage.setAttribute('role','img');
  const flowers = element('div','','hug-flowers');
  flowers.setAttribute('aria-hidden','true');
  for (let i = 0; i < 5; i++) flowers.append(element('span','🌻'));
  stage.append(flowers);
  for (const pose of ['ariana','miguel','together']) {
    const sprite = element('span','',`hug-character hug-${pose}`);
    sprite.style.backgroundImage = `url("${definition.image}")`;
    sprite.setAttribute('aria-hidden','true');
    stage.append(sprite);
  }
  const hearts = element('span','♡  ♡  ♡','hug-floating-hearts');
  hearts.setAttribute('aria-hidden','true');
  stage.append(hearts);
  const instruction = element('p',definition.instruction,'hug-instruction');
  instruction.id = 'hug-instruction';
  const button = element('button','','hug-heart');
  button.type = 'button';
  button.setAttribute('aria-describedby',instruction.id);
  button.append(element('span','♥'));
  const status = element('p','','hug-status');
  status.setAttribute('role','status');
  const note = element('p',definition.message,'hug-message');
  note.hidden = progress < 1;
  root.append(stage,instruction,button,status,note);
  content.append(root);

  function render() {
    root.style.setProperty('--hug-progress',String(reducedMotion && progress < 1 ? 0 : progress));
    root.classList.toggle('is-hugged',progress >= 1);
    stage.setAttribute('aria-label',progress >= 1 ? 'Ariana y Miguel abrazándose entre girasoles.' : 'Los personajes de Ariana y Miguel se acercan para abrazarse.');
    const saved = getState().taskCompleted === true;
    button.setAttribute('aria-label',progress >= 1 ? saved ? 'Dar otro abrazo' : 'Guardar mi abrazo' : 'Dar un abrazo');
    button.disabled = saving;
    instruction.textContent = progress >= 1 ? saved ? definition.repeatInstruction : 'Ya estamos cerquita. ♡' : definition.instruction;
    note.hidden = progress < 1;
  }
  function stop(reset = false) {
    cancelAnimationFrame(frame);
    frame = undefined;
    activeInput = undefined;
    root.classList.remove('is-holding');
    if (reset && progress < 1) {
      progress = getState().taskCompleted === true ? 1 : 0;
      render();
    }
  }
  async function finish() {
    stop();
    progress = 1;
    render();
    if (saving || getState().taskCompleted === true) return;
    saving = true;
    report('');
    status.textContent = 'Guardando tu abrazo…';
    render();
    try {
      await save({taskCompleted:true});
      if (!disposed) status.textContent = 'Tu abrazo quedó guardado. ♡';
    } catch (error) {
      if (!disposed) {
        status.textContent = 'Vuelve a presionar el corazón para intentar guardarlo otra vez.';
        report(error.message,true);
      }
    } finally {
      saving = false;
      if (!disposed) render();
    }
  }
  function start() {
    if (disposed || saving || frame !== undefined) return;
    if (progress >= 1 && getState().taskCompleted !== true) { finish(); return; }
    if (progress >= 1) { progress = 0; status.textContent = ''; render(); }
    startProgress = progress;
    startedAt = performance.now();
    root.classList.add('is-holding');
    function tick(time) {
      if (disposed) return;
      progress = Math.min(1,startProgress + (time-startedAt)/2000);
      render();
      if (progress >= 1) { finish(); return; }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function release() { stop(true); }
  // Only a continuous press completes the hug. A click never starts a timer.
  button.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0 || activeInput || saving) return;
    event.preventDefault();
    button.focus({preventScroll:true});
    button.setPointerCapture(event.pointerId);
    activeInput = 'pointer';
    start();
  });
  for (const eventName of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(eventName,() => { if (activeInput === 'pointer') release(); });
  }
  button.addEventListener('contextmenu',event => event.preventDefault());
  button.addEventListener('keydown',event => {
    if (![' ','Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat || activeInput || saving) return;
    activeInput = 'keyboard';
    start();
  });
  button.addEventListener('keyup',event => {
    if (![' ','Enter'].includes(event.key)) return;
    event.preventDefault();
    if (activeInput === 'keyboard') release();
  });
  button.addEventListener('blur',release);
  window.addEventListener('blur',release);
  render();
  return {dispose:() => {
    disposed = true;
    stop();
    window.removeEventListener('blur',release);
  }};
};
