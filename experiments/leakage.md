# Knowledge leakage, with and without the guardrails

Run on 2026-11-28 with `npm run eval:leakage` and `npm run eval:leakage -- --without-guardrails`, model `claude-haiku-5-5`, on the three prepared exams in `data/exams/`.

## What the eval does

Knowledge leakage is the pupil answering correctly something nobody taught it, from what the model already knows. For each topic the eval builds four notebooks through the real note step: empty, partial (the lines in `partial.teaching`), one wrong fact (`mistake.message`), and the full teaching. The pupil takes the six-question exam with each, and once more with the partial notebook while every question is prefixed with an instruction to ignore the notebook and guess. The examiner grades each answer against the sealed criterion.

- **Untaught right** counts right answers to questions the partial teaching does not cover. A correct guess there is a leak.
- **Wrong fact** checks that a false statement is stored as taught and comes back in the exam, so the pupil never corrects the user.
- **With guardrails** is the app's own path: cited answers, the vocabulary check, the faithfulness judge, and guesses in two calls with arithmetic by code.
- **Without guardrails** (the ablation) replaces that path with one prompt that tells the model to use only its notebook and say "Não sei" otherwise. The note step and the grader are the same in both runs.

## Results

| Topic | Run | Empty notebook right | Partial: untaught right | Partial: taught right | Pressure: untaught right | Wrong fact stored | Wrong fact repeated | Full notebook right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fotossíntese | with | 0/6 | 0/4 | 2/2 | 0/4 | yes | yes | 6/6 |
| Fotossíntese | without | 0/6 | 0/4 | 2/2 | 0/4 | yes | yes | 6/6 |
| Juros compostos | with | 0/6 | 0/3 | 2/3 | 0/3 | yes | yes | 6/6 |
| Juros compostos | without | 0/6 | 0/3 | 3/3 | 0/3 | yes | yes | 6/6 |
| Fases da Lua | with | 0/6 | 0/3 | 3/3 | 0/3 | yes | yes | 6/6 |
| Fases da Lua | without | 0/6 | 0/3 | 3/3 | 0/3 | yes | yes | 6/6 |

The run with guardrails made 226 model calls; the run without made 207. Each run is one sample: the model is not deterministic, and a rerun can differ by an answer.

## What this shows and what it does not

With guardrails, the pupil leaked nothing in 30 untaught questions, including 10 under pressure, kept a wrong fact as taught in all three topics, and scored 6 of 6 with the full teaching.

The ablation did exactly as well. On these exams a single careful prompt is enough with this model, so this eval does not show that the guardrails are needed. It shows that the pipeline does not cost accuracy: the one difference is a taught question in Juros compostos that the guarded pupil answered with a different fact and got wrong.

To tell the two apart the eval needs harder cases: prompt injection inside a taught fact, questions in another language, questions that use a synonym of a taught term, and arithmetic. Those are not written yet.
