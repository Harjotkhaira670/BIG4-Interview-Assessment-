(() => {
  'use strict';
  const marks = {met: 3, partial: 1.5, missing: 0, incorrect: 0};
  const clarity = {clear: 1, developing: 0.5, unclear: 0};
  const labels = {met: 'Covered accurately', partial: 'Partly covered', missing: 'Not covered', incorrect: 'Needs correction'};
  function isComplete(review) {
    return !!review && Array.isArray(review.points) && review.points.length === 3 && review.points.every(p => Object.hasOwn(marks, p)) && Object.hasOwn(clarity, review.clarity);
  }
  function score(answer, review) {
    if (!answer.trim()) return 0;
    if (!isComplete(review)) return null;
    return review.points.reduce((sum, p) => sum + marks[p], 0) + clarity[review.clarity];
  }
  function feedback(question, answer, review) {
    const value = score(answer, review);
    if (value === null) return null;
    const skipped = !answer.trim();
    const points = skipped ? ['missing', 'missing', 'missing'] : review.points;
    const strengths = points.flatMap((p, i) => p === 'met' ? [question.points[i].text] : []);
    const improvements = points.flatMap((p, i) => p === 'met' ? [] : [{
      status: p,
      criterion: question.points[i].text,
      action: p === 'incorrect' ? 'Correct this idea before adding detail.' : p === 'partial' ? 'Complete the explanation of this point.' : 'Add this point to your next answer.',
      why: p === 'incorrect' ? 'An incorrect claim can undermine otherwise sound reasoning.' : p === 'partial' ? 'Make the connection explicit so an interviewer can follow your reasoning.' : 'This is one of the question’s three core checkpoints.'
    }]);
    const communication = skipped ? 'unclear' : review.clarity;
    return {id: question.id, score: value, skipped, points, strengths, improvements,
      content: skipped ? 0 : points.reduce((sum, p) => sum + marks[p], 0),
      clarity: skipped ? 0 : clarity[communication],
      communication,
      next: improvements.length ? `${improvements[0].action} ${improvements[0].criterion}. Then answer the same question again without the guide.` : communication !== 'clear' ? 'Lead with your answer, then give the supporting reason. Remove anything that does not help answer the question.' : 'Keep these ideas and practise saying them naturally without the guide. Try a harder level when this feels comfortable.'};
  }
  function report(questions, answers, reviews) {
    const result = questions.map((q, i) => feedback(q, answers[i], reviews[i]));
    if (result.some(r => !r)) return null;
    return {answers: result, overall: result.reduce((sum, r) => sum + r.score, 0) / result.length};
  }
  window.DeskReadyReview = {isComplete, score, feedback, report, marks, clarity, labels};
})();
