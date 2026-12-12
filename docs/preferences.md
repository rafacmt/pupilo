# Preferences

What Pupilo asks the user, what it infers, what each answer changes, and what it deliberately does not ask. The sources are listed with their reading depth in [sources.md](sources.md), under "Learner preferences" and "Brazilian law". The study behind this page is a research report with four notes, kept outside the repository; no paper was read in full.

The rule for every preference: it may change how the screens look or how the user is helped, never what the pupil knows, and never whether the pupil signals that a taught fact is true. A preference is a value from a closed list in code, never free text that reaches a prompt.

This page is not legal advice. Where it quotes a law it says only what the text says. It does not claim that Pupilo complies with any law.

## What the first run says and asks

| Step | What it is | What the answer changes | What it never changes |
| --- | --- | --- | --- |
| Welcome | The line "O pupilo é uma inteligência artificial. Sem cadastro. Fica neste navegador." The same first sentence opens "Preferências" and "Privacidade", where a returning user reads it again. | Nothing; it informs. Decreto 12.880/2026, art. 11, I, requires conversational agents to be transparent about their synthetic and automated character. | |
| Study areas, as filter chips on the topic step | The four study areas, any number or none. | The topics suggested on that step. Kept as a preference in the browser and editable on the preferences page. | Every prompt and route, and what the pupil knows: the areas add no example or context. |
| Name and colour of the pupil | The pupil's name, not the user's, and one of six colours. | How the pupil is called and drawn. These are personal choices, with no claim about learning. | What the pupil knows. |
| Topic (required) | One of the suggested topics or the user's own. | The pupil's topic, the exam it can be given, and the first screen of the lesson. | The topic alone adds nothing to the notebook. |
| "Quanto você já sabe sobre {topic}?" (optional) | Three options, none chosen at the start: "Estou começando", "Já sei um pouco", "Sei bem". It sits under the topic on the same screen, so it adds no step. | With "Estou começando", and only when the source search is on, the room offers the search before the user teaches there, until the user answers or sends a message. The answer is kept on the pupil record in the browser. | Every prompt, the pupil's replies, the exam and the grade. The answer is never sent to a route. |
| First fact | What the user teaches first, in their own words. | The notebook, as taught. | |

The first run does not ask how the user prefers to teach, whether the pupil speaks, or the text size. Each keeps its default ("Escrevendo", voice on, normal text), the first-fact step offers "Toque e fale" wherever the browser can listen, and the lesson offers the three settings once, in a card that links to the preferences. Until 2026-11-29 they were three steps before the first fact.

**Why the prior-knowledge question.** Prior knowledge is the learner variable with the best experimental support for adapting instruction. In a meta-analysis of 60 studies, learners with little prior knowledge learned more from instruction with a lot of assistance (d = 0.505), and those with more learned more with little (d = −0.428). The evidence was less clear for younger students and for the humanities (Tetzlaff et al. 2025, abstract). For learning by teaching, a review reports that learners with too little conceptual knowledge gain little from explaining without interaction (Lachner et al. 2022, excerpts). Moving this evidence to someone who teaches an agent is an extrapolation. That is why the answer changes only the help offered to the user, a source to read first, and not the pupil.

## The preferences page

The settings are in "Ajustes" in the app menu, linked from the first run's welcome as "Ajustes". Every setting is stored in this browser. Lesson, exam and source-search requests include the selected language (`locale`). The other settings stay on the device. The same record keeps `settingsOffered`, whether the lesson already offered the one-time card that points to these settings. It also keeps `sidebar`, whether the menu from 900px up is the full sidebar (`open`, the default) or its rail of icons (`rail`); it is chosen with the button beside "Pupilo" or with Cmd+\ (Mac) / Ctrl+\, not on this page.

| Setting | Values | What it changes |
| --- | --- | --- |
| Voz do pupilo | A switch, off until the user turns it on | Whether the pupil's replies are read aloud with a voice installed on the device. It is the same mute choice as the button in the room. |
| Som | A switch, on by default | A short synthesised sound when the pupil notes a fact (the same for every fact), for the pupil's right or wrong answer in an exam, for a medal or badge and for the diploma. In "Voz e microfone". It is also silent while the lesson's mute button is pressed, and with reduced motion, whether chosen here or asked by the system. |
| Reduzir movimento | A switch, off by default, when it follows the system | On, it stops the animations of the pupil and of the screens even when the system does not ask for reduced motion. |
| Tema | Sistema, Claro, Escuro, in a segmented control | "Sistema" follows the device's light or dark setting; the other two hold one. Every colour token has a light and a dark value, and the drawings read the tokens, so they follow too. |
| Estilo do pupilo | Desenhado, 3D; Desenhado by default, also for anyone whose stored preferences predate the choice. Not shown in Ajustes: the drawn iso notebook is the style. A browser that stored 3D before the choice was hidden keeps it | How every pupil on screen is drawn: the drawn notebook in the soft style, with its spine band and Vini's faces, items and bubbles, or Vini's 3D notebook. The notebook, the exams and the badges stay the same. |
| Tamanho do texto | 100%, 110%, 120%, 130%, 140%, on a slider that stops only on them, the value above its right end | Every text size times the chosen share. The old "Maior" reads as 120%. |
| O que você quer estudar? | Linguagens, Matemática, Ciências da Natureza, Ciências Humanas; any number, or none | The topics suggested when a pupil is created: about three ordinary Ensino Médio chapters per chosen area, from a closed list in `lib/pupils.ts`, those with a prepared exam first. With no area, the three prepared topics. A suggested topic without a prepared exam is like any topic the user types. |
| Modo desenho | Ligado, Desligado; on by default | Whether the lesson shows the button that attaches a drawing to a message. The facts still come only from the text; the drawing lets the pupil point at a part the text did not explain and ask what it is. |
| Folha do desenho | Lisa, Pautada, Quadriculada, Pontilhada, Pauta musical; Pautada by default | The paper shown behind the strokes while drawing, chosen from the settings button in the drawing sheet beside the colour, not on this page. It is drawn on screen only: the drawing kept with the message and sent to the model is white paper with the strokes, the same image for every choice, so the look step never reads the ruling as part of the drawing. Kept as `ruling`. |
| Espessura do traço | Fina, Média, Grossa, Muito grossa, for each drawing tool apart; Média by default | How thick the pen, the eraser, the rectangle and the circle draw, chosen by pressing the tool already in use in the drawing sheet. It changes only the strokes drawn after it; each stroke keeps its own. Kept as `sizes`. |
| Prateleira giratória (Em teste) | Ligada, Desligada; off by default, so the shelf is the wall shelf; "Ligada" shows the cover flow (Vini's #43) | Whether the shelf is the cover flow row instead of the board. An idea in test. Kept as `turningShelf`: the `coverFlow` field that browsers stored while the cover flow was the default is not read, so each of them is back on the wall shelf once. |
| Como você prefere ensinar? | Falando, Escrevendo; Escrevendo by default. Not shown in Ajustes: a browser that stored Falando keeps it. In the lesson, ⌘⇧Space or Ctrl+Shift+Space starts and stops the microphone | With "Falando", the microphone is the main control where the user teaches, and the text field stays. |

The four areas are those the BNCC uses for Ensino Médio. "Ciências Humanas" is short for "Ciências Humanas e Sociais Aplicadas". They were taken from a search excerpt of the BNCC document, not from the document read in full.

## What "Você como professor" shows

"Você como professor", in Progresso, counts activity from the user's own pupils. Example pupils keep their individual history and seals. They contribute to none of the personal counts:

- how many of the pupils' "por quê" and "como" questions the user answered with a new fact;
- facts taught, topics, exams taken, open doubts, facts corrected, and exam questions a pupil missed and later answered right;
- how the facts were taught (spoken, typed, pasted);
- facts and exams per study area, by suggested topic, with topics the user wrote under "Outros assuntos";
- the days on which a lesson turn noted a fact.

Older badge lists stored only badge IDs. The browser keeps those IDs under `pupilo.badges.legacy` and rebuilds active badges from its remaining personal pupils. For a pupil deleted before the migration, the old IDs carry no record of who earned them. Personal badges saved after migration survive the deletion of the pupil that earned them.

Everything is computed in the browser from the records, and nothing is sent to a route. For the days, each record keeps the local date (YYYY-MM-DD, no time) of every lesson turn that noted a fact. Records from before this was kept have no dates and are left out of that count, and the page says so.

It has no streak, no "days in a row", no goal or ranking, and no notification. The only points are Vini's badge points, on "Progresso › Insígnias": a point per taught fact not pasted (up to 40 a pupil), and for exams only the first attempt of each round, as for levels and the diploma, with 10 for taking it, 10 more for passing it, 10 more for all six right and 5 for each question answered right after a miss; a review earns nothing, so repeating a round never adds points. The badges count exams by the same rule. Decreto 12.880/2026 art. 9 lists rewards for time of use among the incentives to compulsive use, so the page counts days and never rewards coming back. No number on it says or implies that the user's facts are right or wrong: the only scores are the pupil's exam scores per round, as before. The "por quê" and "como" count is what the design rests on, from the teachable-agent studies in [sources.md](sources.md); the page does not claim it improves learning.

## Teaching a topic again

After a round, the exams page offers "Ensinar de novo do zero": a new pupil with a blank notebook, the same topic and colour and the same six questions of round 1. The pupil's notebook never forgets, so asking the same pupil again later would test nothing about the user; teaching a blank pupil again is the user's own retrieval. The two round-1 scores sit side by side. It is a choice, never a reminder, a date or a prompt to come back (Decreto 12.880/2026 art. 9).

## Doubts on a later day

When a pupil with open doubts is opened on a day after the exam that left them, its first doubt card says "Voltei com 2 dúvidas da prova de 28 de novembro.", and the shelf's "Hora de revisar" shows that pupil first. Spacing a doubt over days helps it stick, so the doubt waits where the user will see it. It states the exam's day only: it counts no days, keeps no streak, says nothing about time away and sends nothing (Decreto 12.880/2026 art. 9).

## Before each exam

When "Testar" starts an exam, the room asks once, under "Antes de começar": "Quantas das 6 perguntas você acha que {name} vai acertar?", with the numbers 0 to 6 and "Pular". Opening the prediction from the keyboard moves focus to its question. The room announces when the exam is being prepared and gives the score once the result arrives. The answer is kept on that exam in this browser and shown beside the score ("Você disse 4. Nina acertou 2.", or "Nina acertou 2 de 6." when skipped, on the result, and "Sua previsão: 4" on the exams page). It asks about the pupil's score, never about a fact. It changes no score, earns nothing, and the gap is not commented on. This is a judgment of learning, a prediction of how well something was learned; comparing it with the result is called calibration. The studies on it are not yet in [sources.md](sources.md).

## What the product infers

Only the form of a message, never anything about the person:

- How each fact was taught: spoken, typed or pasted (`lib/origin.ts`). It is shown beside the fact in the notebook.
- When a message is mostly pasted and long, the pupil asks once for the user's own words. It decides by length only, never by content.
- When more than 60% of the words of a message (six words or more) appear in one source the user saved, the pupil asks the same question once: the text was typed out from the source. It compares words with the saved snippet only, never whether the text is right (`copiesSource` in `lib/origin.ts`).

Pupilo does not infer age, gender, region or ability from the text or the voice.

## A speech style that was built and left out

A reply-length setting ("Respostas curtas" / "Respostas normais") and a register setting ("Descontraído" / "Neutro") for the pupil's lesson replies were built and measured with `eval:conversation`, once per style. Two thresholds set beforehand failed:

- normal + "Neutro" asked a follow-up question in 2 of 4 lessons, against a minimum of 3;
- short + "Descontraído" opened its reply to a wrong fact with "Hmm, não entendi." and its reply to the right fact with "Anotei.".

The change is not in the app. The numbers and the method are in [experiments/speech-style.md](../experiments/speech-style.md).

## What the product does not ask, and why

| Not asked | Reason | Source |
| --- | --- | --- |
| Learning style (visual, auditory, kinesthetic) | Matching instruction to a declared style has not been shown to help in well-designed studies. A review found "virtually no evidence" for the pattern the idea needs. A mini-review of adequately designed studies found very low, non-significant effects. A 2024 meta-analysis found a small average benefit (g = 0.31), but the pattern appeared in only 26% of the measures and in few high-quality studies, and its authors advise against adopting it. Asking would also teach that the label means something: in 37 survey samples, 89.1% of educators believed in it. No Brazilian sample was found. | Pashler et al. 2008; Aslaksen and Lorås 2018; Clinton-Lisell and Litzinger 2024; Newton and Salvi 2020 |
| Personality, or how the user wants to be talked to | There is nothing for it to change: what the pupil knows must not depend on who the user is, and the one manner setting that was tried failed its checks (above). In a test of 13 models, conditioning the model on a user profile degraded reasoning accuracy and raised agreement with wrong positions. | arXiv 2608.28833 |
| The user's name | Not needed to teach a virtual student. There is no account. LGPD art. 6, III limits processing to the minimum necessary. | LGPD |
| Age and school stage | They would have no legitimate effect, because the pupil's terms come only from what was taught. Lei 15.211/2025 art. 10 requires experiences suited to age, and art. 9, §1 bars self-declared age where content is improper or prohibited for minors. Whether not asking is enough has not been reviewed by a lawyer. | Lei 15.211/2025; LGPD art. 6, III |
| School, city, email | Not needed, and there is no account. | LGPD art. 6, III |
| Health or learning difficulties | Not needed. Health data is sensitive personal data under LGPD art. 5, II. | LGPD |
| Interests beyond the study areas | The study areas are asked, and their only effect is which topic names are suggested. They never reach a route or a prompt, and they add no example, context or knowledge to the pupil: interests used that way would bring knowledge from outside the notebook. A list of personal interests is not asked. Khan Academy reported that adding students' interests to Khanmigo's instructions did not improve engagement, math solving or conversation length. That result is a search excerpt: the page returned 404 on 2026-11-29 and its date is unverified. | Khan Academy (search excerpt only) |
| A daily goal | Pupilo has no reminders, streak, plan or daily goal. Its achievements reward what the user did while teaching (see below), never how often or how long they used it, so a goal would change nothing on the next screen. Decreto 12.880/2026 art. 9 lists rewards for time of use and excessive notifications among the incentives to compulsive use. | Decreto 12.880/2026 |

## Achievements

There are 18 achievements, defined as data in `lib/achievements.ts` and computed in the browser from the records. Each one is for something the user did while teaching:

- teaching facts, and answering the pupil's "por quê" and "como" with a new fact;
- explaining again in their own words when the pupil asked;
- teaching by voice, linking every fact in the map, changing a fact, and resolving a doubt;
- taking exams and rounds, asking the pupil something the notebook did not have;
- studying in several areas, opening a source and then teaching, asking to print the study sheet;
- having the pupil keep a conclusion.

Some have three tiers ("Lápis", "Caneta", "Nanquim") at fixed counts.

What they never do:

- **Truth.** None depends on whether a taught fact is true. Each fires on a count or an action that is the same for a right fact and a wrong one. The exam-based ones (first exam, a second round, a higher score, 6 of 6, no open doubt, a doubt resolved) read exam results that are already shown. A second round, a higher score and 6 of 6 read only the first attempt of each round: a repetition ("Repetir a rodada") asks the same six questions again and counts for none of them.
- **Frequency.** None depends on days, time of use or anything in a row, and none sends a notification. Decreto 12.880/2026 art. 9 lists rewards for time of use among the incentives to compulsive use; "Dias com aula" stays a plain count.

Four achievements need a small counter on the pupil record, set only by the action it names:

- explaining again after the pupil asked for the user's own words, with a message that is neither the same text nor pasted;
- a question the pupil answered with "Isso eu ainda não sei";
- a source link opened, and a fact taught after it;
- a press of "Imprimir folha de estudo". Whether the page was actually printed cannot be known, so the description says the user asked to print.

The achievements a pupil's record earns on its own are pressed into its cover, three at most. When a lesson turn or an exam earns one, the room shows it once, over the pupil, after the reply has finished and never during an exam.

Around the achievements:

- **Level.** Each pupil has a level from its exam scores, which the room already shows: Calouro, Aprendiz, Veterano (at least 4 of 6 on the first attempt of a round), Especialista (6 of 6 on a first attempt). A repetition never raises the level or opens the diploma, and 4 of 6 is the only pass mark: a new round is offered after every finished exam, whatever the score.
- **Title.** The user has a title from what their pupils showed in exams, each topic counted once at its best pupil and only first attempts read: Monitor (any), Professor (a pupil at Veterano), Mestre (two topics at Veterano, or one at Especialista), Catedrático (three topics at Especialista). It used to count achievements, so eight achievements made a "Mestre" who had never passed an exam.
- **Next step.** Each pupil has one next step, derived from its state in a fixed order: the first fact, 5 facts, a pending "por quê" or "como", the first exam, an open doubt, a new round. It is a suggestion and blocks nothing.
- **Diploma.** A pupil at the top level has a diploma page, drawn in the browser. The name the user may type on it is kept only while the page is open. It is never stored or sent, and printing or saving the image makes no request.

None of these depends on days or time of use.

