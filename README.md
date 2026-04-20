# Visible Text Replacer

Chrome extension that replaces visible page text using one find string and one replace string.

## What it does

- Replaces text nodes shown on the page.
- Matches text case-insensitively, so `hello`, `Hello`, and `HELLO` all match the same rule.
- Keeps working when new content appears, including infinite scroll.
- Does not change link targets, URLs, or other element attributes.

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder.

## Use

1. Open the extension popup.
2. Enter the text to find.
3. Enter the replacement text.
4. Turn on **Enable replacement on pages**.
5. Click **Save**.

Open tabs with matching text should update automatically. If you clear the rule, open pages should restore automatically.
