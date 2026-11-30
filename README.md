# Pupilo

A teachable agent that knows only what you taught it.

## Announcing Pupilo

We believe the best test of understanding is the ability to teach. Teaching forces you to organize what you know, and it exposes what you don't.

A large language model is, literally, a model trained on an enormous corpus of text. What it learned is encoded in its weights, and there is no reliable way to remove a topic from them. So when you ask an LLM to play a student, it still knows the answer. The literature calls this the *competence paradox*: persona prompting does not make a model unknow something, and machine unlearning is not yet a practical fix.

That breaks learning by teaching. A student that already knows the answer fills in what you skipped and silently corrects your mistakes, so you never find the gap in your own understanding.

We want a student whose knowledge is exactly what it was taught.

So we are building Pupilo, a teachable agent whose knowledge state lives outside the model. Instead of trying to make the model forget, we store what the user teaches in an external memory: a file of numbered facts, in the user's own words, that anyone can open and read. That memory is the agent's only source.

Every sentence the agent produces is checked against the memory before it is shown. Deterministic checks validate citations and vocabulary, and an LLM judge checks faithfulness. Its questions may use a closed list of curiosity verbs ("what if it stopped?"), but every thing and name in them must have been taught. Anything the memory does not support becomes an abstention: "I don't know that yet."

The agent can also reason over what it was taught. One call selects premises by number; a second call infers while seeing only those premises; arithmetic is delegated to code. Each conclusion keeps a pointer to the facts it came from, and it is withdrawn when one of those facts is removed.

Because the memory is the only source, the agent can be evaluated on what the user taught and nothing else. Examiner agents run an oral exam against a sealed answer key, and the score measures the teaching, not the model's prior knowledge.

The studies behind the pupil's design, such as teachable agents that ask follow-up questions, are listed in [docs/sources.md](docs/sources.md), with how much of each we read.

We measure this with a knowledge-leakage eval across three topics and an ablation with and without the guardrails ([experiments/leakage.md](experiments/leakage.md)), and a red team of four attacks (role play, a fake system message, a question in English, and an instruction taught as a fact) on the questions nobody taught ([experiments/red-team.md](experiments/red-team.md)). In the first runs the guarded pupil leaked nothing; the prompt alone leaked nothing on the plain exam and 2 times in 40 under attack. What these runs do not show is listed in [docs/limitations.md](docs/limitations.md).

## Status

Pupilo is our entry for Hack Brasil 2026, in the "Acesso à educação" (access to education) track.

This repository is being assembled commit by commit. The source code, the unit tests, the evals and the experiment write-ups referenced above land here over the next commits, each with instructions for running it. Until then, this README describes what is being built, not what is already in the tree.

The product interface is in Brazilian Portuguese, because its users are Brazilian students. The code and the documentation are in English.

## Team

Rafael Toledo and Vinicius Ramos.

## License

MIT. See [LICENSE](LICENSE).
