# Sources

The studies and techniques Pupilo's design rests on, what each one found, and which decision it supports. Each entry says how much of the source was read, so nobody quotes a paper further than we checked it.

Reading depth: **excerpts** means the relevant sections were read; **abstract** means only the abstract and search excerpts; **not re-read** means the idea was used in the design from prior knowledge and the source has not been checked again.

## Learning by teaching and teachable agents

### Jin, Lee, Shin, Kim. Teach AI How to Code: Using Large Language Models as Teachable Agents for Programming Education. CHI 2024.

<https://dl.acm.org/doi/10.1145/3613904.3642349> · project page <https://teachyou.kixlab.org/> · read: excerpts

- A formative study found that an LLM tutee with its pre-trained knowledge was seen as too competent: it answered before being taught and made about twice as many knowledge statements as the people teaching it, which took away their chances to explain.
- AlgoBo keeps the tutee's knowledge state as explicit data (facts and code) outside the model and answers through a Reflect-Respond pipeline. In the user study the facts started empty.
- With the agent switching into a questioner that asks "why" and "how" (Mode-shifting) plus feedback on teaching, the share of knowledge-building messages rose from 3.5% to 8.4% (N=40, p=0.03, Cohen's d=0.71). Metacognition ratings and cognitive load did not differ.
- The discussion proposes letting learners set the agent's starting knowledge, so someone who knows the basics can skip them.

Supports: the notebook kept outside the model; the pupil never drawing on the model's own knowledge; follow-up questions as the pupil's main move; the optional "already knew" section written by the user.

### Playing Dumb to Get Smart: Creating and Evaluating an LLM-based Teachable Agent within University Computer Science Classes. CHI 2025.

<https://dl.acm.org/doi/10.1145/3706598.3713644> · read: excerpts

- MatlabTutee is told by prompt to feign limited knowledge and make mistakes. Four studies, 119 students in total.
- No significant difference in pre/post knowledge tests between conditions. Heavier use correlated with better post-test scores in one study.
- Teaching the agent drew explaining and reasoning at levels comparable to teaching a human partner, while a plain assistant drew passive receiving.
- Students noticed when the agent learned too quickly or asked questions too advanced for a novice. The authors recommend pacing the simulated learning.

Supports: not relying on a prompt to make the model play ignorant; keeping the pupil's pace that of a novice. Also the reason we claim no learning gain we did not measure.

### Ameen, Shahriar, Mallavarapu, Jiang, Matsuda. Beyond prior knowledge: the predictive role of knowledge-building in tutor learning. Behaviormetrika 53(2), 2026.

<https://link.springer.com/article/10.1007/s41237-026-00294-9> · read: excerpts

- 23 middle-school students taught an agent that asks adaptive follow-up questions (the ExpectAdapt framework).
- The ratio of knowledge-building responses to those questions predicted post-test scores (β=0.30 conceptual, β=0.35 procedural) and was not explained by pre-test scores. Students with low prior knowledge who gave more such responses reached scores comparable to high-prior peers.
- The questions that worked mirrored what the tutor had just said and targeted the parts of an expected answer the tutor had not yet conveyed.

Supports: a "why" or "how" about the user's last message as the pupil's most frequent move, and one follow-up when the reply adds nothing. Questions steered by the hidden answer key are a candidate for later; they need their own leakage eval first.

### Roscoe, Chi. Understanding Tutor Learning: Knowledge-Building and Knowledge-Telling in Peer Tutors' Explanations and Questions. Review of Educational Research 77(4), 2007.

<https://journals.sagepub.com/doi/abs/10.3102/0034654307309920> · read: abstract

- Tutors tend to tell what they already know. Learning comes from reflective knowledge-building: monitoring one's own understanding, integrating and elaborating. Deeper tutee questions can draw it out.

Supports: the pupil asking questions instead of only acknowledging.

### Matsuda, Weng, Wall. The Effect of Metacognitive Scaffolding for Learning by Teaching a Teachable Agent. International Journal of Artificial Intelligence in Education 30(1), 2020.

read: abstract

- Reported effects of teaching a teachable agent are mixed, with positive and null results across studies.

Supports: describing learning by teaching as a promising mechanism, not a proven gain.

## Reasoning with provenance

### Creswell, Shanahan, Higgins. Selection-Inference: Exploiting Large Language Models for Interpretable Logical Reasoning. 2022.

<https://arxiv.org/abs/2205.09712> · not re-read

Used for: the pupil's guesses. One call selects fact numbers, a second infers while seeing only those facts.

### Park, O'Brien, Cai, Morris, Liang, Bernstein. Generative Agents: Interactive Simulacra of Human Behavior. UIST 2023.

<https://arxiv.org/abs/2304.03442> · not re-read

Used for: storing each guess with the facts it came from, so it is dropped when one of them is removed.

## Question forms

### Clean Language (David Grove) · not re-read

Used for: questions that reuse the speaker's own words and add as little as possible.

### Klein, Calderwood, MacGregor. Critical Decision Method for Eliciting Knowledge. IEEE Transactions on Systems, Man, and Cybernetics 19(3), 1989. · not re-read

Used for: the "and without X?" probe.

## Interaction references

Products looked at for interaction patterns. These are design references, not evidence of learning.

### First run: Brilliant, Duolingo and Quizlet (iOS), flows viewed on Mobbin, November 2026

Viewed as screenshots only.

- Brilliant, [onboarding](https://mobbin.com/flows/30231b26-5284-4891-b613-193a16c55b2e). Taken: one question per screen asked by the character in a bubble, a segmented progress bar, one button at the bottom.
- Duolingo, [adding the math course](https://mobbin.com/flows/590c9eaf-9037-40c1-acf7-7c0cfcbcefe9). Taken: the user does the product's main action before any explanation.
- Quizlet, [onboarding](https://mobbin.com/flows/2327db2e-02f8-41d5-9ce3-4d19bf2a8816). Left out: the sign-up wall, the paid plan screen, and the questions about the user (age, goal).

Left out of all three: streaks, points and praise for a right answer, because the pupil never signals whether a fact is true.

### Duolingo (iOS), screens and flows viewed on Mobbin, November 2026

Flows: [onboarding](https://mobbin.com/flows/b0b4f93f-5637-46ec-9d77-49ecda6b991d), [completing a lesson](https://mobbin.com/flows/40841c36-1296-4b96-95a1-1e1c60c64b83). Viewed as screenshots only.

Taken: one question per screen asked by the character, with "start from scratch" as the recommended option; a verdict band at the bottom after each answer; a missed item returning with a "previous mistake" tag; a closing screen with three numbers and a line that varies with the result; feedback attached to the message it refers to; a "time to review" card at the top of the practice area.

Left out: showing the correct answer after a mistake, which is the opposite of Pupilo's rule; hearts, gems, leagues and streaks, because the reward here is the pupil knowing more and an error is material to work with, not something to punish.
