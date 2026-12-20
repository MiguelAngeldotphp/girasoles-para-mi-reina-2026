globalThis.buildGirasolDogChat = function(content, definition, {getState,save,report}) {
  let disposed = false, pending = false, animating = false, timer, rendered = 0;
  const keep = document.querySelector('#keep');
  const names = {chester:'Chester',coco:'Coco',ariana:'Ariana'};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function element(tag,text,className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function avatar(speaker) {
    const node = element('span','',`dog-avatar avatar-${speaker}`);
    node.setAttribute('aria-hidden','true');
    return node;
  }
  const chat = element('section','','dog-chat');
  const header = element('header','','dog-chat-header');
  const portraits = element('div','','dog-chat-portraits');
  portraits.append(avatar('chester'),avatar('coco'));
  const headerText = element('div');
  headerText.append(element('h3',definition.header),element('p',definition.subtitle));
  header.append(portraits,headerText);
  const messages = element('div','','dog-chat-messages');
  messages.setAttribute('role','log');
  messages.setAttribute('aria-label','Conversación de Ariana, Chester y Coco');
  messages.setAttribute('aria-live','polite');
  messages.setAttribute('aria-relevant','additions');
  messages.tabIndex = 0;
  const typing = element('p','','dog-chat-typing');
  typing.setAttribute('role','status');
  typing.hidden = true;
  const choices = element('div','','dog-chat-choices');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Elige qué responder');
  const done = element('p',definition.completion,'dog-chat-done');
  done.setAttribute('role','status');
  done.hidden = true;
  chat.append(header,messages,typing,choices,done);
  content.append(chat);
  function timeline() {
    const result = [], replies = getState().dogChatReplies ?? {};
    for (const stage of definition.stages) {
      result.push(...stage.messages);
      const reply = stage.replies.find(reply => reply.id === replies[stage.id]);
      if (!reply) break;
      result.push({speaker:'ariana',text:reply.text},...reply.messages);
    }
    return result;
  }
  function append(message) {
    const row = element('div','',`dog-message from-${message.speaker}`);
    const bubble = element('div','','dog-bubble');
    bubble.append(element('span',names[message.speaker],'dog-speaker'),element('p',message.text));
    if (message.speaker !== 'ariana') row.append(avatar(message.speaker));
    row.append(bubble);
    messages.append(row);
    rendered++;
    messages.scrollTop = messages.scrollHeight;
  }
  function renderChoices() {
    if (disposed) return;
    choices.replaceChildren();
    const state = getState();
    keep.disabled = pending;
    keep.textContent = state.dogChatCompleted ? 'Volver al jardín ♡' : 'Seguir después ♡';
    done.hidden = !state.dogChatCompleted || animating;
    if (animating || state.dogChatCompleted) return;
    const stage = definition.stages.find(stage => !state.dogChatReplies?.[stage.id]);
    if (!stage) return;
    choices.append(element('p','¿Qué les respondes, Ariana?','dog-chat-prompt'));
    for (const reply of stage.replies) {
      const button = element('button',reply.text,'dog-chat-reply');
      button.type = 'button';
      button.disabled = pending;
      button.addEventListener('click',async () => {
        if (pending || animating || disposed) return;
        pending = true;
        report('');
        renderChoices();
        try {
          await save({dogChatReplies:{[stage.id]:reply.id}});
          if (!disposed) refresh(true);
        } catch (error) { if (!disposed) report(error.message,true); }
        finally { pending = false; renderChoices(); }
      });
      choices.append(button);
    }
  }
  function refresh(animate) {
    if (disposed) return;
    clearTimeout(timer);
    const entries = timeline();
    if (!animate || reducedMotion) {
      while (rendered < entries.length) append(entries[rendered]);
      animating = false;
      typing.hidden = true;
      renderChoices();
      return;
    }
    animating = true;
    renderChoices();
    function reveal() {
      if (disposed) return;
      if (rendered >= entries.length) {
        animating = false;
        typing.hidden = true;
        renderChoices();
        return;
      }
      const message = entries[rendered];
      if (message.speaker === 'ariana') { append(message); reveal(); return; }
      typing.textContent = `${names[message.speaker]} está escribiendo…`;
      typing.hidden = false;
      timer = setTimeout(() => { append(message); reveal(); },400);
    }
    reveal();
  }
  refresh(Object.keys(getState().dogChatReplies ?? {}).length === 0);
  return {dispose:() => { disposed = true; clearTimeout(timer); keep.disabled = false; }};
};
