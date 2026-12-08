globalThis.GirasolStory = (() => {
  function fail(message, code) { const error = new Error(message); error.code = code; throw error; }
  function normalizeAnswers(definition, answers) {
    if (!answers || typeof answers !== 'object' || Array.isArray(answers) ||
      Object.keys(answers).length !== definition.questions.length ||
      definition.questions.some(question => typeof answers[question.id] !== 'string' ||
        !answers[question.id].trim() || answers[question.id].trim().length > question.maxLength)) {
      fail('Completa las cinco respuestas y respeta la longitud indicada en cada campo.', 'INVALID_STORY_ANSWERS');
    }
    return Object.fromEntries(definition.questions.map(question => [question.id, answers[question.id].trim()]));
  }
  function compose(definition, answers, variantId) {
    answers = normalizeAnswers(definition, answers);
    const variant = definition.variants.find(variant => variant.id === variantId);
    if (!variant) fail('Esa versión no forma parte de nuestra historia.', 'INVALID_STORY_VARIANT');
    return {variantId, title:variant.title, answers,
      paragraphs:variant.paragraphs.map(paragraph => paragraph.replace(/\{\{(\w+)\}\}/g, (_, id) => answers[id] ?? ''))};
  }
  return Object.freeze({normalizeAnswers, compose});
})();
