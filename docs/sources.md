# Sources

The studies and techniques Pupilo's design rests on, what each one found, and which decision it supports. Each entry says how much of the source was read, so nobody quotes a paper further than we checked it.

Reading depth: **excerpts** means the relevant sections were read; **abstract** means only the abstract and search excerpts; **not re-read** means the idea was used in the design from prior knowledge and the source has not been checked again. For the entries on learner preferences and law: **read in full** means the whole official text was read; **page read** means the page was fetched and read; **search excerpt** means only the excerpt a search returned was seen, which is not enough to quote it in public text. Their excerpts were read through a fetch tool that returns a model-written extraction of the page, so numbers come from that extraction, not from our own reading of the PDF.

## Learning by teaching and teachable agents

### Jin, Lee, Shin, Kim. Teach AI How to Code: Using Large Language Models as Teachable Agents for Programming Education. CHI 2024.

<https://dl.acm.org/doi/10.1145/3613904.3642349> · project page <https://teachyou.kixlab.org/> · read: excerpts

- A formative study found that an LLM tutee with its pre-trained knowledge was seen as too competent: it answered before being taught and made about twice as many knowledge statements as the people teaching it, which took away their chances to explain.
- AlgoBo keeps the tutee's knowledge state as explicit data (facts and code) outside the model and answers through a Reflect-Respond pipeline. In the user study the facts started empty.
- With the agent switching into a questioner that asks "why" and "how" (Mode-shifting) plus feedback on teaching, the share of knowledge-building messages rose from 3.5% to 8.4% (N=40, p=0.03, Cohen's d=0.71). Metacognition ratings and cognitive load did not differ.
- The discussion proposes letting learners set the agent's starting knowledge, so someone who knows the basics can skip them.

Supports: the notebook kept outside the model; the pupil never drawing on the model's own knowledge; follow-up questions as the pupil's main move.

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

## Learner preferences

What is worth asking a learner and adapting to. Used in [preferences.md](preferences.md). No paper here was read in full.

### Pashler, McDaniel, Rohrer, Bjork. Review of learning styles. Psychological Science in the Public Interest 9(3), 2008.

<https://doi.org/10.1111/j.1539-6053.2009.01038.x> · read: abstract

- People state preferences about how to receive information, but the review found "virtually no evidence" for the pattern the matching idea needs, in which the best method for one style is not the best for another. It concludes there is no adequate basis for assessing styles in school practice, and notes that many versions were never tested.
- Supports: not asking for a learning style.

### Aslaksen, Lorås. Mini-review of modality-specific learning styles. Frontiers in Psychology 9:1538, 2018.

<https://doi.org/10.3389/fpsyg.2018.01538> · read: abstract

- Restricted to studies with an adequate design: effects were very low and not significant.
- Supports: not asking for a learning style.

### Clinton-Lisell, Litzinger. Meta-analysis of matching instruction to learning styles. Frontiers in Psychology 15:1428732, 2024.

<https://www.frontiersin.org/articles/10.3389/fpsyg.2024.1428732/full> · read: excerpts (the first 100,000 characters of the page)

- 21 studies, 1,712 participants: an average benefit of matching of g = 0.31 (the results section gives 0.32, a small internal discrepancy). Only 26% of the outcome measures showed the crossover pattern, only five studies met quality standards, and the authors advise against adoption.
- Supports: not asking for a learning style.

### Newton, Salvi. Systematic review of surveys on belief in learning styles. Frontiers in Education 5:602451, 2020.

<https://www.frontiersin.org/articles/10.3389/feduc.2020.602451/full> · read: excerpts (the first 100,000 characters of the page)

- 89.1% of educators across 37 samples in 18 countries believed matching instruction to styles is effective, 86% to 95% in the Latin American samples. The paper gives the totals inconsistently in different sections. No Brazilian sample appears.
- Supports: saying in the documentation why the product does not ask.

### Tetzlaff, Simonsmeier, Peters, Brod. Meta-analysis of the expertise reversal effect. Learning and Instruction 98:102142, 2025.

<https://doi.org/10.1016/j.learninstruc.2025.102142> · read: abstract

- 60 studies: learners with little prior knowledge learn more with high assistance (d = 0.505), those with more learn more with low assistance (d = −0.428). The evidence is less clear for younger students and for the humanities and language learning.
- Supports: the optional prior-knowledge question, and offering a source first to someone who is starting.

### Lachner, Hoogerheide, van Gog, Renkl. Review of teaching without interaction. Educational Psychology Review 34, 2022.

<https://link.springer.com/article/10.1007/s10648-021-09643-4> · read: excerpts

- Learners with too little conceptual prior knowledge gain little from explaining without interaction.
- Supports: the prior-knowledge question changing the help given to the user, not the pupil.

### Preprint on personalization and sycophancy in 13 models. arXiv 2608.28833, 2026.

<https://arxiv.org/html/2608.28833v1> · read: excerpts

- Conditioning a model on a profile of the user degraded benchmark reasoning accuracy and raised agreement with wrong positions.
- Supports: no profile of the user reaches a prompt.

### Khan Academy blog, on student interests in Khanmigo. Date unverified.

<https://blog.khanacademy.org/student-interests-ai-tutoring/> · read: search excerpt only. The page returned 404 when fetched on 2026-11-29, and the date is unverified.

- Khanmigo conversations were randomised with and without the student's interest list in the instructions; adding it "did not improve engagement, math solving, or conversation length".
- Cited only with that label. Supports: not asking for a list of interests.

### MEC/CNE. Base Nacional Comum Curricular (BNCC), Ensino Médio.

<https://www.gov.br/mec/pt-br/cne/arquivos/bncc_ensino_medio.pdf> · read: search excerpt only

- Ensino Médio is organised in four areas: "Linguagens e suas Tecnologias, Matemática e suas Tecnologias, Ciências da Natureza e suas Tecnologias, Ciências Humanas e Sociais Aplicadas".
- Supports: the four study areas on the first run and the preferences page.

### MEC. Base Nacional Comum Curricular (BNCC), Ciências (Ensino Fundamental) and Ciências da Natureza e suas Tecnologias (Ensino Médio).

<https://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf>, <https://piracicaba.sp.gov.br/wp-content/uploads/2024/10/BNCC.pdf> · read: the Ensino Fundamental skill tables by Firecrawl, and the Ensino Médio skill tables (printed pages 555 and 557–560) with `pdftotext`, on 2026-12-12

- 63 skills of Ciências from the 6th to the 9th year (EF06CI01–EF09CI17) and 26 of Ciências da Natureza in Ensino Médio (EM13CNT101–107, EM13CNT201–209, EM13CNT301–310), with their text, in `data/bncc/ciencias.json`. Two Ensino Fundamental extraction errors (EF07CI14, EF09CI16) were corrected to the official wording, checked against state education portals that quote it. The Ensino Médio text comes from the homologated MEC document hosted by Piracicaba, not the preliminary Ensino Médio PDF.
- Supports: the BNCC codes on the teacher's sheet and the class exam.

## Brazilian law

Read for the preferences and the notice in the first run. This is not legal advice, and Pupilo does not claim to comply; a lawyer has not reviewed these readings.

### Lei 13.709/2018 (LGPD).

<https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm> · read in full

- Art. 6, III limits processing to the minimum necessary. Art. 5, II defines sensitive personal data, health data included. Art. 9 requires clear information on purpose, controller and sharing.
- Supports: not asking for the user's name, age, school, city, email or health.

### Lei 15.211/2025 (ECA Digital).

<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm> · read in full

- Art. 10 requires experiences suited to age. The ban on self-declared age in art. 9, §1 applies to content that is improper or prohibited for minors.
- Supports: recording, as an open question, that the product asks no age.

### Decreto 12.880/2026.

<https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2026/Decreto/D12880.htm> · read in full

- Art. 11, I requires conversational agents to be transparent about their synthetic and automated character. Art. 9 lists, among the incentives to compulsive use, hidden natural stopping points, rewards for time of use and excessive notifications.
- Supports: the line "O pupilo é uma inteligência artificial." on the welcome step, "Preferências" and "Privacidade", and asking no daily goal.

## Interaction references

Products looked at for interaction patterns. These are design references, not evidence of learning.

### First run: Brilliant, Duolingo and Quizlet (iOS), flows viewed on Mobbin, November 2026

Viewed as screenshots only.

- Brilliant, [onboarding](https://mobbin.com/flows/30231b26-5284-4891-b613-193a16c55b2e). Taken: one question per screen asked by the character in a bubble, a segmented progress bar, one button at the bottom.
- Duolingo, [adding the math course](https://mobbin.com/flows/590c9eaf-9037-40c1-acf7-7c0cfcbcefe9). Taken: the user does the product's main action before any explanation.
- Quizlet, [onboarding](https://mobbin.com/flows/2327db2e-02f8-41d5-9ce3-4d19bf2a8816). Left out: the sign-up wall, the paid plan screen, and the questions about the user (age, goal).

Left out of all three: streaks and praise for a right answer, because the pupil never signals whether a fact is true. Points were left out at first and added later in a form that keeps that rule: they count facts and the first attempt of each round, never a review and never whether a fact is right ([accessories](pupil-character.md#accessories)).

### Achievements: AllTrails, Reddit, stoic., Cal AI and ClassPass, viewed on Mobbin and in the owner's uistash library, November 2026

Viewed as screenshots only by the design system work; nothing was copied and no code was read. Used for the seals, the badges and the moment in `components/achievements/`.

- AllTrails, "National park stamps". Taken: achievements as collectible stamps; locked ones in the same shape, drained of colour; a plain count. Left out: illustrated full-colour stamps, the share button.
- Reddit, streak badges (an image in uistash). Taken: locked badges as grey-on-grey relief. Left out: the streak itself and its day counters.
- stoic., "You've unlocked a new badge". Taken: one object, one short line, no confetti. Left out: the sheet that blocks the screen, the share button, the unlock date as a reward.
- Cal AI, badge grid. Taken: one neutral treatment for every locked badge. Left out: metallic gradients, shields, numbers of days in a row.
- ClassPass, achievements list. Taken: the description stays visible on a locked item, so the list says what to do. Left out: the list layout.

The object behind the cover relief is a notary's dry seal: a mark pressed into the material with no ink, which is why the seals have no colour of their own.

### App shell: Google Classroom, Descript, SchoolAI, Spellbook, incident.io, Cal AI and Searchable, viewed on Mobbin and in the owner's uistash library, November 2026

Viewed as screenshots only by the design system work on 2026-11-29; nothing was copied and no code was read. Used for the menu, the page frame, the tabs and the section cards in `components/shell/`.

- Google Classroom, [class page with sidebar](https://mobbin.com/screens/bc901877-1e04-4510-a4c2-a7d2cee9d968). Taken: each class as a row in the menu with its own colour mark; a row of tabs for the class's pages. Left out: the hamburger, the top app bar, the underlined tabs, the banner.
- Descript, ["Learn" with sidebar](https://mobbin.com/screens/d72579f2-f1af-4ce5-b6b5-88aa345f7286). Taken: a sidebar on a slightly darker fill with no line, groups under small muted labels, the current row as a filled rounded row. Left out: the search bar, the workspace switcher, the upgrade banner.
- SchoolAI, [home with sidebar](https://mobbin.com/screens/8dc2ee59-a44a-47d0-a26a-6e00c3df8ed7). Taken: few top-level rows with one icon each. Left out: the account menu, the hero carousel.
- Spellbook, [settings](https://mobbin.com/screens/0b128b78-18fc-4eb4-996f-c48557c1d602). Taken: settings as small titled groups, each a card outlined on all sides. Left out: toggles and chevron rows; ours keep the round choices.
- incident.io, [settings overview](https://mobbin.com/screens/f12f3e02-0c13-47da-8369-65164d7c8bc6). Taken: a card with a small icon tile, a title and one line, as in the empty state. Left out: the long grouped settings menu.
- Cal AI, [progress (iOS)](https://mobbin.com/screens/83228df6-1eb1-446f-beaa-f7fe9cc827f1). Taken: a floating pill as the bottom bar, with the current item on a filled pill. Left out: the round add button, the blur.
- Searchable, [tutorials](https://mobbin.com/screens/98145430-e683-489f-8a74-2761fe173a2a). Taken: pill links as a second level of navigation. Left out: the modal frame.
- From the owner's uistash library: "Gaming platform sidebar navigation menu", for the current row as a white row with a hairline on a grey sidebar and the settings row pinned to the bottom (left out: the plan badge and the renewal card); and "Sidebar", for a small labelled group of the user's own items under the main rows (left out: the icon rail and its tooltip).

### Ways to teach: Intercom, Canva and Contra, viewed on Mobbin, November 2026

Used for `TeachWays`, the lesson's empty state. Viewed as screenshots only. The owner's own reference, a dark assistant start screen with six cards whose line icons have small faces, was described to this work and not seen.

- Intercom, [new chat](https://mobbin.com/screens/c9b71ba0-6b38-4aeb-96e4-26e9f9a8cab1). Taken: suggestions as outlined cards with a bold line and a muted line saying what a press does. Left out: the serif greeting, the suggestions under the field.
- Canva, [new chat](https://mobbin.com/screens/86e35457-0a85-4255-b746-b44caec167e3). Taken: the cards above the field, which stays at the bottom with the microphone. Left out: the illustrated cards, the gradients, the sideways scroll.
- Contra, [new chat](https://mobbin.com/screens/34bcf616-7852-4214-aa73-e2d7d6550bac). Taken: the character above one question. Left out: the chips that fill in a whole request.

What differs from all three: their suggestions are tasks with content. Ours are ways of explaining, with no content about the topic, because the pupil brings no knowledge.

### Landing page: Superr, Craft, Firecrawl, Attio, Neura and Medusa, from the owner's uistash library, November 2026

Used for the public page in `components/site/`. Read as captures of the sites, with their design notes, their style sheets and a record of their animations (property, duration, easing). No code, text or image was copied.

- Superr (superr.ai), an AI notebook for schoolchildren. Taken: the page is built from the product's own object, a notebook, with ruled paper and tabs; a small drawn icon beside each sentence it explains. Left out: handwriting, stickers, watercolour scenes, name labels, the child's voice in the copy.
- Craft (craft.do). Taken: the product shown as small interface cards on a soft panel, not as a screenshot; hover as a 0.2 s change of colour only. Left out: the photograph of people, the testimonials, the sky illustration.
- Firecrawl (firecrawl.dev). Taken: a near-white page, hairlines, one accent, medium-weight headings near 60px; a faint dotted grid behind panels. Left out: the spinning and endlessly scrolling decorations, the logo strip, the orange headline text.
- Attio (attio.com). Taken: entrances that play once, in about half a second, on opacity and position, with pieces of the interface following one after another. Left out: blur as an animated property, radar rings that loop forever.
- Neura and Medusa (coded references). Taken: a centred hero with a pill navigation and one primary button; pieces that sit on a panel rising from its edge. Left out: Neura's serif and blue gradient button, Medusa's fanned and rotated cards and its gradient backdrop.

What several share, and the page follows: one page colour, one accent, generous space, motion that plays once on entering and never loops in front of the reader. The page's own rules stay above them: the durations and the easing are the design tokens, only position, opacity and background colour move, and with reduced motion nothing moves.

### Duolingo (iOS), screens and flows viewed on Mobbin, November 2026

Flows: [onboarding](https://mobbin.com/flows/b0b4f93f-5637-46ec-9d77-49ecda6b991d), [completing a lesson](https://mobbin.com/flows/40841c36-1296-4b96-95a1-1e1c60c64b83). Viewed as screenshots only.

Taken: one question per screen asked by the character, with "start from scratch" as the recommended option; a verdict band at the bottom after each answer; a missed item returning with a "previous mistake" tag; a closing screen with three numbers and a line that varies with the result; feedback attached to the message it refers to; a "time to review" card at the top of the practice area.

Left out: showing the correct answer after a mistake, which is the opposite of Pupilo's rule; hearts, gems, leagues and streaks, because an error is material to work with, not something to punish, and nothing here rewards time of use. What the pupil earns is tied to what it holds and to its exams. Nothing is taken away for a mistake, and an achievement stays once it is earned.
