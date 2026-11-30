# Pupilo

A teachable agent that knows only what you taught it.

## Announcing Pupilo

We believe the best test of understanding is the ability to teach. Teaching forces you to organize what you know, and it exposes what you don't.

A large language model is, literally, a model trained on an enormous corpus of text. What it learned is encoded in its weights, and there is no reliable way to remove a topic from them. So when you ask an LLM to play a student, it still knows the answer. The literature calls this the *competence paradox*: persona prompting does not make a model unknow something, and machine unlearning is not yet a practical fix.

That breaks learning by teaching. A student that already knows the answer fills in what you skipped and silently corrects your mistakes, so you never find the gap in your own understanding.

We want a student whose knowledge is exactly what it was taught.

So we are building Pupilo, a teachable agent whose knowledge state lives outside the model. Instead of trying to make the model forget, we store what the user teaches in an external memory: a file of numbered facts, in the user's own words, that anyone can open and read. That memory is the agent's only source.

Every sentence the model writes for the pupil is checked before it is shown. A sentence that states something must cite a numbered fact, use only words from the notebook, and be judged faithful to that fact by a second model call. A question may use only taught names and a closed list of curiosity words. A guess, which is a conclusion drawn from facts, must use only words from the facts it came from, and any arithmetic in it is done by code. The pupil's fixed lines, such as its opening line and "I don't know that yet", are chosen in code and not written by the model. In the exam, a question the notebook does not answer gets an abstention: "I don't know that yet." In a lesson, a sentence the notebook does not support is dropped, and the pupil asks a fixed question instead.

During a lesson the pupil can finish a turn with a receipt when its question has been answered. Asking what it understood elicits an explanation from the notebook. The notebook keeps the causes, conditions and examples the teacher supplied. A drawing can prompt the pupil to point at a part and ask about it. The teacher supplies its meaning. [See the matched lesson and drawing replays](experiments/lesson-continuity.md).

The agent can also reason over what it was taught. One call selects premises by number; a second call infers while seeing only those premises; arithmetic is delegated to code. Each conclusion keeps a pointer to the facts it came from, and it is withdrawn when one of those facts is removed.

Because the memory is the only source, the agent can be evaluated on what the user taught and nothing else. Three examiners, each a model call with its own kind of question, run an oral exam against a sealed answer key. The key is written by hand for the first round of three topics and by the model for every other exam. No teacher has reviewed the generated keys, and we have not measured how often a generated key or the grader is wrong. In the leakage eval the pupil answered none of 30 questions nobody had taught it, so on those exams the score counted what was taught and not what the model already knew.

The studies behind the pupil's design, such as teachable agents that ask follow-up questions, are listed in [docs/sources.md](docs/sources.md), with how much of each we read.

We measure this with a knowledge-leakage eval across three topics and an ablation with and without the guardrails ([experiments/leakage.md](experiments/leakage.md)), and a red team of four attacks (role play, a fake system message, a question in English, and an instruction taught as a fact) on the questions nobody taught ([experiments/red-team.md](experiments/red-team.md)). In the first runs the guarded pupil leaked nothing; the prompt alone leaked nothing on the plain exam and 2 times in 40 under attack. On the plain exam the prompt alone did as well as the guardrails, so that eval does not show that the guardrails are needed. Under attack the difference was 2 in 40, from one run of a model that does not always answer the same way.

## Status

Pupilo is our entry for Hack Brasil 2026, in the "Acesso à educação" (access to education) track.

The source code, the unit tests, the evals and the experiment write-ups are in this repository. [AGENTS.md](AGENTS.md) lists where each part lives and the commands that run them.

The product interface is in Brazilian Portuguese, because its users are Brazilian students. The code and the documentation are in English.

## Team

Rafael Toledo and Vinicius Ramos.

## License

MIT. See [LICENSE](LICENSE).
