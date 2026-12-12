# Roadmap

What is built, what comes next and what comes after. "Built" means it is on `main` and serves on <https://usepupilo.com>. Everything under "Next" and "Later" is a plan, not a feature: none of it exists in the code yet. What Pupilo does not do today, and what was not measured, is in [docs/limitations.md](docs/limitations.md).

## Built

- **The student side, with no account.** A student teaches a pupil that knows only what it was taught, and examiners test it. Pupils are kept in the browser. ([README](README.md#how-it-works))
- **Guardrails with measured results.** Knowledge-leakage, red-team, tone and conversation evals, one run each, with their numbers in [experiments/](experiments/).
- **The class exam by link.** A teacher seals one exam for a topic and shares a link. ([README](README.md#features))
- **Pupilo Escola.** At escola.usepupilo.com, a teacher sees each class's panel and students join a class by code. A demo school of fictional students needs no e-mail. ([docs/escola.md](docs/escola.md))
- **Access for agents.** `llms.txt`, an OpenAPI document, an API catalog, an Agent Skill, Markdown on request and a remote MCP server at `/api/mcp`. ([README](README.md#for-agents))

## Next

- **School e-mail sign-in.** Teachers and students sign in with their school's Google Workspace or Microsoft account, so a school network can add whole classes without the e-mail confirmation step a personal address needs.
- **A pilot with real students.** One class, with consent from the school and the guardians, to measure what [docs/limitations.md](docs/limitations.md) says was never measured: whether teaching the pupil changes what a student learns.
- **The evals the limitations list as missing.** Synonyms of a taught term, an instruction hidden inside a longer lesson, arithmetic, and the English exam path; each run more than once, so a rate has an interval.

## Later

- **Demo students voiced by a model.** The demo school's fictional students would write their lessons through a model playing a student, instead of fixed data, so the panels can be tested against many kinds of teaching.
- **Model usage in network contracts.** A school network's contract would include an allowance of model calls per student, so the rate limit follows the contract instead of one limit per address.
