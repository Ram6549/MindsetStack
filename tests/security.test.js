import test from 'node:test';
import assert from 'node:assert/strict';
import { isWebLink } from '../electron/security.js';

test('external link policy permits web URLs and rejects OS handlers and credentials', () => {
  for (const url of ['https://example.org/help', 'http://localhost:5173']) assert.equal(isWebLink(url), true);
  for (const url of ['file:///C:/Windows/notepad.exe', 'javascript:alert(1)', 'data:text/html,test', 'ms-settings:', 'mailto:test@example.org', 'https://user:password@example.org', 'not a url']) assert.equal(isWebLink(url), false);
});
