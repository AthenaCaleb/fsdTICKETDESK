/**
 * Tiny helper shared by the structural (source-scan) checks in both
 * backendChecks.js and frontendChecks.js. The TODO(STUDENT) comments in
 * this codebase deliberately spell out example code (e.g. `AbortController`,
 * `ticketSchema.index({...})`) as part of their instructions - a naive
 * regex over the raw source would match that example text and report a
 * stub as "done." Stripping comments first means a check only matches
 * code the student actually wrote.
 *
 * This is a heuristic strip (not a real parser), which is fine for the
 * fairly plain component/model code in this app - it is not applied to
 * arbitrary untrusted input.
 */
export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
    .replace(/(^|[^:"'`])\/\/.*$/gm, '$1'); // line comments (best-effort; ignores `//` inside strings)
}
