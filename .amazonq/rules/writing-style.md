---
title: Writing style (ASD-STE100)
summary: The shared style guides, the project text rules and the glossary for the integration.
---

# Writing style (ASD-STE100)

All English text in this project follows ASD-STE100 Simplified Technical English (STE).
The shared style guides hold the generic rules. This file is the project layer.

```text
Style: prestomation/style-guides
```

A project that starts from the template keeps the pointer to the shared guides. It replaces
the glossary rows and adds its own product names to the W-10 rule below.

## The shared guides

Read the files on the `main` branch of <https://github.com/prestomation/style-guides>.
Do not copy or pin them.

| Layer | File | Covers |
| --- | --- | --- |
| L0 | [base/base.md](https://github.com/prestomation/style-guides/blob/main/base/base.md) | W-, S-, P-, V- and T- rules for all text |
| L0 | [base/checklist.md](https://github.com/prestomation/style-guides/blob/main/base/checklist.md) | The checklist before a commit |
| L1 | [oss/docs.md](https://github.com/prestomation/style-guides/blob/main/oss/docs.md) | D- rules for user docs and strings |
| L1 | [oss/ui-text.md](https://github.com/prestomation/style-guides/blob/main/oss/ui-text.md) | U- rules for text in the UI |
| L1 | [oss/changelog.md](https://github.com/prestomation/style-guides/blob/main/oss/changelog.md) | C- rules for `CHANGELOG.md` |
| L1 | [oss/pull-requests.md](https://github.com/prestomation/style-guides/blob/main/oss/pull-requests.md) | R- rules for PR text and review comments |
| L1 | [oss/issues.md](https://github.com/prestomation/style-guides/blob/main/oss/issues.md) | I- rules for issue text |
| L1 | [oss/replies.md](https://github.com/prestomation/style-guides/blob/main/oss/replies.md) | Y- rules for replies to outside people |

A rule ID is stable. If the shared repo removes a rule, its `removed.md` gives the ID.
The changelog rules of this project are in [changelog-and-release.md](changelog-and-release.md).
The PR body layout and the issue rules are in [pr-workflow.md](pr-workflow.md).

## Overrides

A rule of this project wins over a shared rule.

- **C-02 lead length.** A lead has 2 to 5 words, and 8 words at most
  ([changelog-and-release.md](changelog-and-release.md#the-bold-lead)).

## Scope

STE applies to user docs (`README.md`, `CHANGELOG.md`, `docs/`, `website/docs/intro.md`),
user-facing strings (`strings.json`, `services.yaml`, `locales/en.json`, logs and
exceptions), code comments, PR text, review replies and chat replies.

- Other locales are translations (D-10). The key checks are in
  [testing.md](testing.md#translations).
- D-08 applies to the labels in `locales/en.json` and `strings.json`.
- D-09 applies to each description in `services.yaml`.

## Extra rules

- **W-02 words.** Write "show", not "expose".
- **W-10 names.** Home Assistant, HACS, iPhone and Android take no article.
- **V-01 and D-02 opener.** Start a feature section with a fact, such as "The integration
  supports a sensor for each item". Do not open with a scene from daily life.
- **V-03 verbs.** The software does not carry, learn or refuse. It supports, stores, reads,
  writes, adds, removes and marks.
- **T-04 to T-10 are strict** for `CHANGELOG.md` and all user documentation.

## Vale

- `.vale.ini` uses 3 styles: the pinned `ai-tells` package, the shared `STE` package and
  the local `Project` style. `vale sync` gets `STE.zip` from the `latest` release of the
  shared repo.
- `styles/Project/` holds only the words of this project for V-03. Put a generic token in
  the shared `STE` style. Put a project noun here.
- If STE and `ai-tells` disagree, STE wins. Disable the Vale rule for that line with an
  inline comment.
- Vale reads a whole list as one block, and its regexes cross sentence ends. Keep
  commas out of list items. Do not start 2 sentences in a row with the same word, or
  `StackedAnaphora` fires.
- Do not start a list item with a bold noun phrase and a colon, such as
  "**The dashboard card**: ...". `LabelAndExplain` fires on "The X:" and "A X:".
  A bold UI name with no article, such as "**Two-way sync**: turn this off", is
  acceptable.
- Run `vale <file>` on each documentation file that you change. How the `vale` CI job runs
  is in [ci-and-ha-versions.md](ci-and-ha-versions.md#vale).

## Glossary of approved names

W-01 applies these names. Use these names and no others for these things. When you build
on the template, replace the rows for the example feature with the nouns of your own
domain.

| Use this | Not this | Note |
| --- | --- | --- |
| item | entry, record, thing | The example feature. Replace it with your own noun. |
| value | amount, number, count | The integer on an item. |
| panel | sidebar panel, admin UI, management UI | The panel is in the Home Assistant sidebar. Say that as a sentence, not as a name. |
| card | dashboard card, Lovelace card | |
| admin | administrator, owner | |
| user | member, person | "non-admin user" is permitted. |
| Home Assistant | HA | `HA` is permitted in code comments and PR text. |
| service | action | Home Assistant renamed services to actions. This project keeps "service". |
| event | signal, notification | A Home Assistant bus event. |
| websocket command | ws command, socket call | |
| config entry | integration entry, entry | |
| device | | A Home Assistant device. |
| AI agent | assistant, AI assistant, chatbot, LLM, model | Any tool a user asks to write or read data for them. |

Service and code names keep their identifiers. `add_item` stays `add_item` in code and
in a code span. Add a row when a new name appears. A name in this table is a technical
name, so it can be a noun or a verb as listed, and it can appear in a heading.
