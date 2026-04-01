const axios = require('axios');
const cheerio = require('cheerio');
const pdfParse = require('pdf-parse');

const SOURCE_URL = 'https://www.gob.pe/institucion/minsa/normas-legales';

const extractSourceId = (detailUrl = '') => {
  const normalizedUrl = detailUrl.split('?')[0].replace(/\/$/, '');
  return normalizedUrl.substring(normalizedUrl.lastIndexOf('/') + 1);
};

const parsePublishedDate = (value = '') => {
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized || null;
};

const downloadPdfText = async (pdfUrl) => {
  if (!pdfUrl) return '';

  const response = await axios.get(pdfUrl, {
    responseType: 'arraybuffer',
    timeout: 45000,
    maxContentLength: 15 * 1024 * 1024
  });

  const parsed = await pdfParse(Buffer.from(response.data));
  return (parsed.text || '').replace(/\s+/g, ' ').trim();
};

const cleanSummaryText = (html = '', title = '') => {
  const titleText = title.trim();
  const escapedTitle = titleText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`${escapedTitle}[\\s\\S]*?<\\/h3>\\s*<p[^>]*>([\\s\\S]*?)<\\/p>`, 'i'),
    /#\s*\[?Ministerio de Salud\]?[\s\S]*?\n\n([\s\S]*?)\n\n(?:La presente Norma Técnica fue modificada|Esta norma pertenece al compendio|\[!\[Vista preliminar|### )/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (!match?.[1]) continue;
    const text = match[1]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\[[^\]]+\]\([^)]+\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text.length > 30) return text;
  }

  return '';
};

const scrapeLatestDocuments = async () => {
  const response = await axios.get(SOURCE_URL, { timeout: 30000 });
  const content = response.data;
  const detailUrlMatches = [
    ...content.matchAll(/https:\/\/www\.gob\.pe\/institucion\/minsa\/normas-legales\/([a-z0-9-]+)/gi),
    ...content.matchAll(/\/institucion\/minsa\/normas-legales\/([a-z0-9-]+)/gi)
  ];
  const uniqueDetailUrls = [...new Set(detailUrlMatches.map((match) => match[0].startsWith('http') ? match[0] : `https://www.gob.pe${match[0]}`))]
    .filter((url) => /\/normas-legales\/\d/.test(url))
    .slice(0, 20);
  const documents = [];

  for (const detailUrl of uniqueDetailUrls) {
    try {
      const detailResponse = await axios.get(detailUrl, { timeout: 30000 });
      const $ = cheerio.load(detailResponse.data);
      const title =
        $('h1 + h3').first().text().replace(/\s+/g, ' ').trim() ||
        $('h3').filter((_, el) => $(el).text().includes('Resolución') || $(el).text().includes('Resolucion')).first().text().replace(/\s+/g, ' ').trim() ||
        $('title').text().split(' - ')[0].replace(/\s+/g, ' ').trim();
      const summary = cleanSummaryText(detailResponse.data, title);
      const pdfUrl =
        $('a[href*=".pdf"]').first().attr('href') ||
        $('a:contains("Descargar")').first().attr('href') ||
        null;
      const dateText = $.text().match(/\d{1,2} de [a-záéíóú]+ de \d{4}/i)?.[0] || '';
      const sourceId = extractSourceId(detailUrl);

      if (!title || title === 'Ministerio de Salud' || !sourceId || documents.some((item) => item.sourceId === sourceId)) {
        continue;
      }

      documents.push({
        sourceId,
        title,
        summary,
        publishedAt: parsePublishedDate(dateText),
        detailUrl,
        pdfUrl,
        category: title.split(' N.')[0] || 'Norma legal'
      });
    } catch (error) {
      continue;
    }
  }

  return documents;
};

module.exports = { scrapeLatestDocuments, downloadPdfText, SOURCE_URL };
