// Turns chat-style Markdown into text a voice can read: keeps link labels, drops URLs, code fences and formatting marks.
const URL_PATTERN = /\bhttps?:\/\/\S+/giu;

/** @param {string} markdown */
export function plainTextForSpeech(markdown) {
  return String(markdown ?? '')
    .replace(/```[^\n]*\n?/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(URL_PATTERN, ' ')
    .replace(/^\s{0,3}(?:>+|#{1,6}|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__|~~|[*_`])/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
