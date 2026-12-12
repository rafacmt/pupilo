# Contributing

The rules are in [AGENTS.md](AGENTS.md), and they are the same for people and for coding agents. Read it first. This page is the path of one change.

1. **Propose.** Say what you will change and why, in an issue or to the owner, and wait for the go-ahead.
2. **Branch from `main`.** Write the change in this repository. Code copied from another repository is refused, whoever wrote it.
3. **Check it locally.** `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass at every commit. None of them calls a model.
4. **Open a pull request against `main`** and fill in the template. Vercel posts a preview URL on it.
5. **Devin reviews it.** Devin Review reads the pull request. If it approves and CI is green, Devin merges it. If a fix needs no product decision, Devin pushes it to the branch and asks for another review. If it needs one, Devin asks Rafa or Vini to review. The limits are in [AGENTS.md](AGENTS.md).
6. **`main` deploys** to <https://usepupilo.com>.

To report a vulnerability, follow [SECURITY.md](SECURITY.md).
