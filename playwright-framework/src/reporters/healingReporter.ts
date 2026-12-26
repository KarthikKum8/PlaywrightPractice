import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { HEALING_ATTACHMENT, type HealingRecord } from '../common/selfHealing';

const REPORT_FILE = path.resolve(__dirname, '../../healing-report/healing-report.md');

/** Lists every locator that needed a backup during the run, so out-of-date locators get fixed. */
class HealingReporter implements Reporter {
  // Keyed by test, so only the final attempt of a retried test counts.
  private readonly recordsByTest = new Map<string, { title: string; records: HealingRecord[] }>();

  onTestEnd(test: TestCase, result: TestResult): void {
    const records = result.attachments
      .filter((attachment) => attachment.name === HEALING_ATTACHMENT && attachment.body)
      .map((attachment) => JSON.parse(attachment.body!.toString()) as HealingRecord);
    this.recordsByTest.set(test.id, { title: test.title, records });
  }

  onEnd(): void {
    // Nothing ran, for example with --list, so keep the report from the last real run.
    if (this.recordsByTest.size === 0) {
      return;
    }
    const grouped = new Map<string, { record: HealingRecord; tests: Set<string> }>();
    for (const { title, records } of this.recordsByTest.values()) {
      for (const record of records) {
        const key = `${record.name}|${record.brokenLocator}|${record.healedBy}`;
        const entry = grouped.get(key) ?? { record, tests: new Set<string>() };
        entry.tests.add(title);
        grouped.set(key, entry);
      }
    }

    const entries = [...grouped.values()];
    fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
    fs.writeFileSync(REPORT_FILE, this.toMarkdown(entries));
    console.log(
      entries.length === 0
        ? '\nHealing report: no locators needed healing.'
        : `\nHealing report: ${entries.length} locator(s) need fixing. See ${REPORT_FILE}`,
    );
  }

  private toMarkdown(entries: { record: HealingRecord; tests: Set<string> }[]): string {
    const lines = ['# Healing report', '', `Run finished: ${new Date().toLocaleString()}`, ''];
    if (entries.length === 0) {
      lines.push('No locators needed healing.');
    } else {
      lines.push(
        `${entries.length} locator(s) passed only because a backup was used. Update each one in its page object.`,
        '',
        '| Locator | Out of date | Worked instead | Tests |',
        '|---|---|---|---|',
      );
      for (const { record, tests } of entries) {
        const cells = [record.name, `\`${record.brokenLocator}\``, `\`${record.healedBy}\``, [...tests].join(', ')];
        lines.push(`| ${cells.map((cell) => cell.replace(/\|/g, '\\|')).join(' | ')} |`);
      }
    }
    return `${lines.join('\n')}\n`;
  }

  printsToStdio(): boolean {
    return false;
  }
}

export default HealingReporter;
