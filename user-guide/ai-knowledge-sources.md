---
title: "Organization settings > AI > Knowledge"
parent: User guide
nav_order: 10.45
---

# Organization settings > AI > Knowledge

**Organization settings > AI > Knowledge** (`/settings/ai/knowledge`) is where an organization gives its
[AI agents](ai-agents.md) the notes that make their work fit the organization: runbooks, naming
conventions and architecture notes. Built-in triage, remediation and summary runs retrieve the
matching excerpts, and the AI agent cites them in its result. The page is shown to people who hold
`ai_knowledge:read` (from v0.38.3 the Member role has it, for approved texts that are in use and open to them; a folder for the whole organization stays with `ai_knowledge:manage`); writing, approving and deleting need `ai_knowledge:manage`. Owners and
administrators hold both.

This page describes v0.37.0 and later. Up to v0.36.x knowledge was a tab with sources and documents, without drafts,
and approving a source approved the texts in it. The old address leads to the new page.

Do not write down owners, criticality or SLAs: they come from your assets. Nothing in a knowledge
file changes a finding by itself (see [what a citation can do](#how-ai-agents-use-it)).

## Folders and files

Folders and files are on one side of the page, the editor is on the other. Every file follows the two answers of its folder:

- **Who may read it**: **Everyone** (every AI agent of the organization) or **Only some teams** (only AI agents in the teams
  you pick).
- **How sensitive is it**: **Normal** or **Sensitive**. Sensitive text is masked strictly and only reaches AI agents that are
  allowed restricted data ([use cases](ai-use-cases.md)).

An organization can keep 50 folders, 2,000 documents and 50 MB in total. A file is plain text or Markdown, up to 256 KB.

## Write a file

1. Choose **New file**, or **Add files** to add several `.md` and `.txt` files at once. Each file gets its own result.
2. Write. The editor has line numbers, Markdown colours, a split view and templates. The text is saved while you write, as
   a **Draft**. A draft never reaches an AI agent.
3. Choose **Send for approval**.

- When the text cannot be saved, it stays in your browser for up to 7 days, unless it seems to hold a password or key.
- When somebody else saved in between, you choose which text stays (**Keep mine** or **Use theirs**).
- A text that holds a credential is refused. The page names the line.
- Text that reads like instructions to an AI is **Held back** until a reviewer approves it anyway.

## Approval

Nothing reaches an AI agent until it is approved. Each file is approved on its own, and an approval is given to exactly the
text, file name and folder shown. AI agents get only text that is still exactly what was approved. While a new version waits,
the version in use keeps serving.

By default the author may approve it (a self-approval). An organization that turns on **High-risk automations and AI
knowledge need a second person** under **Organization settings > Organization > Approval rules** needs a second person, the organization owner
excepted; everybody who wrote in a version counts as its author. **Reject** asks what should change, and the writer sees the
reason beside the text. Approving asks for a recent sign-in when the organization asks for re-verification.

| State | Meaning |
|---|---|
| **Draft** | Not sent yet. No AI agent reads it. |
| **Waiting** | Sent, waiting for a reviewer. |
| **Held back** | Waiting, and it reads like instructions to an AI. |
| **In use** | AI agents may retrieve it. |
| **Rejected** | Never reaches an AI agent. |
| **Replaced** | An older version, replaced by a newer approved one. |
| **Off** | The folder is off. AI agents read nothing in it. |

- **History** lists every version. You can compare two of them and restore an old one as a draft.
- **Move to folder** ends the approval: the file waits again in the new folder. After **Rename**, AI agents keep the old name
  until the new one is approved.
- **Delete file** removes every version and the draft, and AI agents stop reading it at once. Past AI runs keep only the ids
  and digests of what they cited.

## Try a question

**Try a question** shows which passages an AI would get for a question, for one AI agent or for any. **Include my draft** adds
your own drafts; only you see that result. It needs `ai_knowledge:manage`.

## How AI agents use it

- Retrieval never crosses organizations, and an AI agent reads only the sources visible to it and
  within its data ceiling.
- Matching excerpts are masked (see [data masking](ai-data-masking.md)), fenced as reference
  material and cited as `kb:<n>`.
- Knowledge alone never changes a finding: a suggestion that rests only on knowledge is written as
  a comment. The AI agent's comment names the cited documents.
- A run's detail lists what it saw (`retrieval_mode`, `knowledge`).

## API

Routes under `/api/v1/ai/knowledge`:

| Route | Purpose |
|---|---|
| `GET` and `POST /sources`, `GET`, `PATCH` and `DELETE /sources/{id}` | folders |
| `POST /sources/{id}/approve`, `/reject` and `/disable` | let AI agents read the approved texts of a folder, or not. Approving a folder approves no text; a folder that is already approved answers 409 |
| `GET` and `POST /files`, `GET`, `PATCH` and `DELETE /files/{id}` | files: list, start, read, rename or move, delete |
| `PUT`, `POST` and `DELETE /files/{id}/draft` | save a draft, restore a version as a draft, discard it |
| `POST /files/{id}/versions` | send the draft for approval |
| `POST /files/{id}/approve` and `/reject` | decide one version. Approving takes the digest of the text that was read |
| `POST /preview` | try a question |

A save over somebody else's later save answers `409 AI_KNOWLEDGE_DRAFT_CHANGED` with who saved and when. `ai_knowledge:read`
alone reads only text in use.
