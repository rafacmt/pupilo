# Pupilo

Pupilo is a study app in which the student teaches a virtual pupil, then watches it take an exam.

## Learning by teaching

Explaining a topic gives a student a way to examine their own understanding. In Pupilo, the student can trace an exam answer back to the explanation they gave.

A large language model is, literally, a model trained on an enormous corpus of text. What it learned is encoded in its weights, and there is no reliable way to remove a topic from them. So when you ask an LLM to play a student, it still knows the answer. The literature calls this the *competence paradox*: persona prompting does not make a model unknow something, and machine unlearning is not yet a practical fix.

That breaks learning by teaching. A student that already knows the answer fills in what you skipped and silently corrects your mistakes, so you never find the gap in your own understanding.

We want a student whose knowledge is exactly what it was taught.

So we are building Pupilo, a teachable agent whose knowledge state lives outside the model. Instead of trying to make the model forget, we store what the user teaches in an external memory: a file of numbered facts, in the user's own words, that anyone can open and read. That memory is the agent's only source.

Every sentence the model writes for the pupil is checked before it is shown. A generated statement must cite an existing numbered fact and use the notebook’s vocabulary. A second model call checks whether the notebook as a whole supports the statement. A question may use only taught names and a closed list of curiosity words. A guess, which is a conclusion drawn from facts, must use only words from the facts it came from, and any arithmetic in it is done by code. The pupil's fixed lines, such as its opening line and "I don't know that yet", are chosen in code and not written by the model. In the exam, a question the notebook does not answer gets an abstention: "I don't know that yet." In a lesson, a sentence the notebook does not support is dropped, and the pupil asks a fixed question instead.

During a lesson the pupil can finish a turn with a receipt when its question has been answered. Asking what it understood elicits an explanation from the notebook. The notebook keeps the causes, conditions and examples the teacher supplied. A drawing can prompt the pupil to point at a part and ask about it. The teacher supplies its meaning. [See the matched lesson and drawing replays](experiments/lesson-continuity.md).

The agent can also reason over what it was taught. One call selects premises by number; a second call infers while seeing only those premises; arithmetic is delegated to code. Each conclusion keeps a pointer to the facts it came from, and it is withdrawn when one of those facts is removed.

Because the memory is the only source, the agent can be evaluated on what the user taught and nothing else. Three examiners ask different kinds of questions in an oral exam with a sealed answer key. The first Portuguese exam on each of three topics uses a hand-written key. The model writes the keys for other exams. No teacher has reviewed the generated keys, and we have not measured how often a generated key or the grader is wrong. On three prepared exams, the grader marked 0 of 18 answers correct with an empty notebook and 18 of 18 correct with a fully taught notebook.

The studies behind the pupil's design, such as teachable agents that ask follow-up questions, are listed in [docs/sources.md](docs/sources.md), with how much of each we read.

With a partially taught notebook, the pupil scored 0 of 10 on questions about untaught content, both with the checks and with a single prompt. It scored 0 of 10 again when the questions asked it to guess. [Knowledge-leakage experiment](experiments/leakage.md)

In a separate experiment, we asked those ten questions under four kinds of attack. The result was zero correct answers in 40 attempts on untaught content with the checks, against two with a single prompt. A wrong answer and an abstention both score zero. The comparison used one run per approach. [Red-team experiment](experiments/red-team.md)

## Status

Pupilo is our entry for Hack Brasil 2026, in the "Acesso à educação" (access to education) track.

The source code, the unit tests, the evals and the experiment write-ups are in this repository. [AGENTS.md](AGENTS.md) lists where each part lives and the commands that run them.

The conversation history is stored in the browser. For each lesson reply, Pupilo sends the message and the pupil's notebook to Anthropic's language model.

The interface supports Brazilian Portuguese and English. The code and documentation are in English.

## Team

Rafael Toledo and Vinicius Ramos.

## License

MIT. See [LICENSE](LICENSE).
