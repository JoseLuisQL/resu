const { STRONG_KEYWORDS, VACCINATION_KEYWORDS, CONTEXT_KEYWORDS } = require('../../config/keywords');

const normalizeText = (value = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const unique = (items) => [...new Set(items)];

const classifyDocument = ({ title = '', summary = '', pdfText = '' }) => {
  const haystack = normalizeText([title, summary, pdfText].filter(Boolean).join(' '));

  const strongMatches = STRONG_KEYWORDS.filter((keyword) => haystack.includes(normalizeText(keyword)));
  const vaccinationMatches = VACCINATION_KEYWORDS.filter((keyword) => haystack.includes(normalizeText(keyword)));
  const contextMatches = CONTEXT_KEYWORDS.filter((keyword) => haystack.includes(normalizeText(keyword)));
  const matchedKeywords = unique([...strongMatches, ...vaccinationMatches, ...contextMatches]);

  let relevanceScore = 0;
  if (strongMatches.length > 0) relevanceScore += 80;
  if (vaccinationMatches.length > 0 && contextMatches.length > 0) relevanceScore += 50;
  if (pdfText) relevanceScore += Math.min(20, matchedKeywords.length * 2);

  return {
    isRelevant: strongMatches.length > 0 || (vaccinationMatches.length > 0 && contextMatches.length > 0),
    relevanceScore,
    matchedKeywords
  };
};

module.exports = { classifyDocument, normalizeText };
