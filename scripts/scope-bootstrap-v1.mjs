/**
 * Scope Bootstrap v1.0.0 to the in-page Internet Explorer content area.
 *
 * Usage: npm run build:browser-css
 *
 * Source: src/styles/vendor/bootstrap-1.0.0.css
 * Output: public/vendor/bootstrap-1.0.0.browser.css
 */

import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const rootDir = path.resolve(import.meta.dirname, '..');
const input = path.join(rootDir, 'src/styles/vendor/bootstrap-1.0.0.css');
const output = path.join(rootDir, 'public/vendor/bootstrap-1.0.0.browser.css');
const scope = '.xp-browser-body';

const css = fs.readFileSync(input, 'utf8');
const root = postcss.parse(css, { from: input });

root.walkRules((rule) => {
	if (rule.parent?.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;

	const selectors = rule.selectors.map((selector) => {
		const value = selector.trim();

		if (value === 'html' || value === 'body') return scope;
		if (value.startsWith('html ') || value.startsWith('body ')) {
			return `${scope}${value.replace(/^(html|body)/, '')}`;
		}
		if (value.startsWith('html.') || value.startsWith('body.')) {
			return `${scope}${value.replace(/^(html|body)/, '')}`;
		}

		return `${scope} ${value}`;
	});

	rule.selectors = [...new Set(selectors)];
});

const banner = `/*!
 * Bootstrap v1.0.0 — scoped browser skin
 *
 * Generated from src/styles/vendor/bootstrap-1.0.0.css.
 * Every selector is prefixed with .xp-browser-body so the framework only
 * affects the in-page Internet Explorer content, never the XP shell.
 *
 * Bootstrap v1.0.0 Copyright 2011 Twitter, Inc.
 * Licensed under the Apache License v2.0.
 * http://www.apache.org/licenses/LICENSE-2.0
 */

`;

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, banner + root.toString(), 'utf8');
console.log(`Wrote ${path.relative(rootDir, output)}`);
