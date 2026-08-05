// Placeholder hook for process-wide teardown beyond what setup.js's afterAll
// already handles per-test-file. Kept as its own file (rather than removing
// the config) so CI logs clearly show a dedicated teardown phase ran.
module.exports = async function globalTeardown() {};
