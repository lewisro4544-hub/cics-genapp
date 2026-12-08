// Reads Playwright's results.json, publishes counts and fails below PASS_THRESHOLD percent.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const threshold = Number(process.env.PASS_THRESHOLD ?? 90);
if (!existsSync('results.json')) {
  console.error('results.json is missing: the Playwright suite did not run');
  process.exit(1);
}
const stats = JSON.parse(readFileSync('results.json', 'utf8')).stats;
const passed = stats.expected + stats.flaky;
const failed = stats.unexpected;
const skipped = stats.skipped;
const total = passed + failed + skipped;
const score = total === 0 ? 0 : Math.round((passed / total) * 1000) / 10;
const lines = [
  '## Post-deployment verification',
  `Target: ${process.env.FRONTEND_URL ?? process.env.BASE_URL ?? 'unknown'}`,
  '',
  '| Total | Passed | Failed | Skipped | Score | Threshold |',
  '| --- | --- | --- | --- | --- | --- |',
  `| ${total} | ${passed} | ${failed} | ${skipped} | ${score}% | ${threshold}% |`,
];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
if (total === 0 || score < threshold) {
  console.error(`Score ${score}% is below the ${threshold}% threshold`);
  process.exit(1);
}
