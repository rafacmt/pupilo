# Preferences

What Pupilo asks the user, what it infers, what each answer changes, and what it deliberately does not ask. The sources are listed with their reading depth in [sources.md](sources.md), under "Learner preferences" and "Brazilian law". The study behind this page is a research report with four notes, kept outside the repository; no paper was read in full.

The rule for every preference: it may change how the screens look or how the user is helped, never what the pupil knows, and never whether the pupil signals that a taught fact is true. A preference is a value from a closed list in code, never free text that reaches a prompt.

This page is not legal advice. Where it quotes a law it says only what the text says. It does not claim that Pupilo complies with any law.

## What the first run says and asks

| Step | What it is | What the answer changes | What it never changes |
| --- | --- | --- | --- |
| "Preferências" and "Privacidade" | The line "O pupilo é uma inteligência artificial.", at the top of "Preferências" with "Você não precisa criar conta, e tudo fica guardado neste navegador, inclusive estas escolhas." and at the start of "Privacidade" with "Ele usa um modelo de linguagem para anotar o que você ensina e para responder com base só nisso." | Nothing; it informs. Decreto 12.880/2026, art. 11, I, requires conversational agents to be transparent about their synthetic and automated character. | |
| Name and colour of the pupil | The pupil's name, not the user's, and one of six colours. | How the pupil is called and drawn. These are personal choices, with no claim about learning. | What the pupil knows. |
| Topic (required) | One of three prepared topics or the user's own. A topic with a word from the list in `lib/topic.ts` (vulgar and pornographic words) is refused with "Escolha outro assunto para o seu pupilo." | The pupil's topic, the exam it can be given, and the first screen of the lesson. | The topic alone adds nothing to the notebook. |
| "Quanto você já sabe sobre {topic}?" (optional) | Three options, none chosen at the start: "Estou começando", "Já sei um pouco", "Sei bem". It sits under the topic on the same screen, so it adds no step. | With "Estou começando", and only when the source search is on, the room offers the search before the user teaches there, until the user answers or sends a message. The answer is kept on the pupil record in the browser. | Every prompt, the pupil's replies, the exam and the grade. The answer is never sent to a route. |
| First fact | What the user teaches first, in their own words. | The notebook, as taught. | |

**Why the prior-knowledge question.** Prior knowledge is the learner variable with the best experimental support for adapting instruction. In a meta-analysis of 60 studies, learners with little prior knowledge learned more from instruction with a lot of assistance (d = 0.505), and those with more learned more with little (d = −0.428). The evidence was less clear for younger students and for the humanities (Tetzlaff et al. 2025, abstract). For learning by teaching, a review reports that learners with too little conceptual knowledge gain little from explaining without interaction (Lachner et al. 2022, excerpts). Moving this evidence to someone who teaches an agent is an extrapolation. That is why the answer changes only the help offered to the user, a source to read first, and not the pupil.

## The preferences page

"Preferências" is linked from the shelf footer and from the first run's welcome. Every setting is kept in this browser and none is sent to a route.

| Setting | Values | What it changes |
| --- | --- | --- |
| Tema | Sistema, Claro, Escuro (each with an icon: a screen, a sun, a moon) | The colours of every screen. "Sistema" takes the light or the dark theme from the device. The pupil's cover colours stay the same. |
| Voz do Pupilo | On, off (a switch) | Whether the pupil's replies are read aloud with a voice installed on the device. When it is off, the room shows no voice button. When it is on, the button beside the pupil's name in the room, which on a phone is in the notebook, silences the pupil for that visit only. |
| Animações | Sistema, Reduzir | "Reduzir" stops the animations of the pupil and of the screens even when the system does not ask for reduced motion. |
| Tamanho do Texto | 100, 110, 120, 130, 140% (a slider) | Every text size, as a percentage of the size set in the browser. |
| Modo Desenho | On, off (a switch); off by default | Whether the room shows the button that attaches a drawing to a message. The facts still come only from the text; the drawing lets the pupil point at a part the text did not explain and ask what it is. |
| Prateleira em Cover Flow | On, off (a switch, in the "Dev Tools" card); off by default | Whether the shelf is a cover flow: every pupil in one row that turns toward the selected one, which comes forward and shows its name, and a pupil with an open doubt now and then shows a "?" bubble, one pupil at a time. Off, the shelf is a flat row with a "Novo Pupilo" slot. The "Dev Tools" card holds ideas under test, which may change or go. |

## What the product infers

Only the form of a message, never anything about the person:

- How each fact was taught: spoken, typed or pasted (`lib/origin.ts`). It is shown beside the fact in the notebook.
- When a message is mostly pasted and long, the pupil asks once for the user's own words. It decides by length only, never by content.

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
| A list of interests | The only use compatible with the product rule is choosing what to teach, which the topic already does. Interests used for examples would bring knowledge from outside the notebook. Khan Academy reported that adding students' interests to Khanmigo's instructions did not improve engagement, math solving or conversation length. That result is a search excerpt: the page returned 404 on 2026-11-29 and its date is unverified. | Khan Academy (search excerpt only) |
| A daily goal | Pupilo has no reminders, streaks or plan, so a goal would change nothing on the next screen. Decreto 12.880/2026 art. 9 lists rewards for time of use and excessive notifications among the incentives to compulsive use. | Decreto 12.880/2026 |
