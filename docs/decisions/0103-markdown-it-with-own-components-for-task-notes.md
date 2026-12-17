# DR-0103: markdown-it with Our Own Components for Task Notes

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

Task notes are Markdown text with links and collapsible sections, shown as formatted text on the web, Android, and iOS. Notes come from typed or pasted text, so formatted notes must show no raw HTML and run no scripts, except the `details` and `summary` elements for collapsible sections. How does the client show task notes as formatted text?

## Considered Options

- markdown-it parses the notes, and our own React Native components show them
- react-native-enriched-markdown
- react-native-marked
- react-native-markdown-display

## Decision Outcome

Chosen option: "markdown-it parses the notes, and our own React Native components show them", because it is the only option where collapsible sections and the rule against raw HTML are fully under the project's control, the same way on every platform.

### Consequences

- Good, because the notes never become HTML. Each HTML token other than `details` and `summary` shows as plain text, so no script can run.
- Good, because the components are plain React Native components, so component tests cover every formatting rule on all platforms.
- Good, because markdown-it is pure JavaScript and adds no native code.
- Bad, because the project writes and maintains its own components for each Markdown element that notes use.
- Bad, because the project pairs each opening `details` token with its closing token itself, since CommonMark ends an HTML block at a blank line.

## Pros and Cons of the Options

### markdown-it parses the notes, and our own React Native components show them

- Good, because markdown-it returns a token stream that a program can turn into any output, not only HTML.
- Good, because markdown-it blocks links that are known to carry scripts, such as `javascript:` links.
- Bad, because markdown-it ships no React Native renderer.

### react-native-enriched-markdown

- Good, because Software Mansion maintains it, and it renders on each platform's own text APIs.
- Good, because it supports CommonMark and GitHub Flavored Markdown.
- Bad, because its documentation does not mention HTML or collapsible sections.
- Bad, because it adds native code, and some of its features are not yet available on the web.

### react-native-marked

- Good, because it accepts a custom renderer and a custom tokenizer.
- Bad, because it treats all HTML as plain text, so collapsible sections need a custom tokenizer.
- Bad, because its documentation does not mention web support.

### react-native-markdown-display

- Bad, because it is no longer maintained.

## Assumptions

- react-native-enriched-markdown does not show `details` and `summary` as collapsible sections. Not found in official sources as of 2026-12-11.
- markdown-it runs in the Expo client on the web, Android, and iOS without changes. Not found in official sources as of 2026-12-11.

## Sources

### [markdown-it: Safety](https://github.com/markdown-it/markdown-it/blob/master/docs/safety.md)

Retrieved 2026-12-11.

- markdown-it blocks links that are known to carry scripts.

  > Also by default `markdown-it` prohibits some kind of links, which could be used for XSS:

  > - `javascript:`, `vbscript:`

### [markdown-it: Architecture](https://github.com/markdown-it/markdown-it/blob/master/docs/architecture.md)

Retrieved 2026-12-11.

- markdown-it returns a token stream that a program can use without its HTML renderer.

  > If you wish, you can call a parser without a renderer and convert the token stream into an AST.

### [CommonMark Spec 0.31.2: HTML blocks](https://spec.commonmark.org/0.31.2/)

Retrieved 2026-12-11.

- `details` and `summary` start an HTML block, and that block ends at a blank line.

  > `colgroup`, `dd`, `details`, `dialog`, …

  > `p`, `param`, `search`, `section`, `summary`, …

  > line is followed by a blank line.

### [react-native-enriched-markdown README](https://github.com/software-mansion/react-native-enriched-markdown)

Retrieved 2026-12-11.

- It renders on each platform's own text APIs and supports CommonMark and GitHub Flavored Markdown.

  > High-performance Markdown rendering built on platform text APIs (no WebView)

  > Full CommonMark compliance with GitHub Flavored Markdown extensions

### [Enriched Markdown documentation](https://enriched.swmansion.com/markdown/)

Retrieved 2026-12-11.

- It is built on React Native's New Architecture, which uses native code.

  > is built on the New Architecture for ultimate performance and reliability your users expect

### [react-native-marked README](https://github.com/gmsgowtham/react-native-marked)

Retrieved 2026-12-11.

- It treats all HTML as plain text.

  > HTML will be treated as plain text.

### [react-native-markdown-display README](https://github.com/iamacup/react-native-markdown-display)

Retrieved 2026-12-11.

- It is no longer maintained.

  > This library is no longer actively maintained.
