/**
 * The landing page's text. The page is in English; the small pieces of interface it draws are translations of the
 * product's Portuguese screens, not captures.
 */
export const COPY = {
  nav: { label: 'Main', how: 'How it works', privacy: 'Privacy', try: 'Try the demo' },
  soon: 'Coming soon',
  title: 'A student that only knows what you taught it.',
  lead: 'In Pupilo, you are the teacher. You explain a topic in your own words to a virtual student, the pupil. It starts knowing nothing and writes every fact in a notebook. That notebook is everything it knows.',
  seeHow: 'See how it works',
  note: 'The pupil is an artificial intelligence. No sign-up: your pupils stay in your browser. The demo is in Brazilian Portuguese.',
  lesson: {
    label: 'A lesson, as an example',
    you: 'The Moon has no light of its own. It reflects the light of the Sun.',
    noted: 'Noted in the notebook · fact 1, fact 2',
    pupil: ['Oh, got it!', 'Why does that happen?'],
  },
  steps: [
    {
      title: 'You teach',
      text: 'Explain the topic in your own words, typing or speaking. The pupil writes each fact in a numbered notebook and asks why and how.',
    },
    {
      title: 'The specialists test',
      text: 'Three specialists ask six questions about the topic. The pupil answers only with what is in the notebook, and you see right or wrong.',
    },
    {
      title: 'The doubts come back',
      text: 'What it could not answer comes back to you as a doubt. That is what those six questions found missing. A wrong fact that no question touches stays in the notebook as you taught it.',
    },
  ],
  teach: {
    label: 'A lesson turn, as an example',
    you: 'The Moon goes around the Earth in about 29 days.',
    noted: 'Noted in the notebook · fact 3',
    pupil: 'One more for the notebook.',
  },
  exam: {
    label: 'An exam question, as an example',
    count: '2/6',
    examiners: ['Professora Exata', 'Seu Porquê', 'Tia Exemplo'],
    examiner: 'Seu Porquê asks',
    question: 'What comes after the full Moon?',
    rows: ['After the full Moon comes the last quarter', 'Between the new and the full Moon comes the first quarter', 'I don’t know'],
    marked: 'ticked',
    verdict: 'Right',
  },
  result: {
    label: 'An exam result, as an example',
    score: '4 of 6',
    marks: ['right', 'right', 'wrong', 'wrong', 'right', 'right'],
    title: 'What Bolota did not know',
    doubts: ['What happens to the tides at full Moon?', 'Why does the Moon always show the same face?'],
  },
  rulesTitle: 'What the pupil knows is written down',
  rules: [
    { title: 'The notebook is everything it knows', text: 'Each fact is numbered, in your own words, and shows whether you spoke, typed or pasted it.' },
    {
      title: 'It brings nothing from outside',
      text: 'Before it reaches the screen, each statement the pupil makes must cite a fact in the notebook and pass a check. What the notebook does not support is dropped, and in the exam it becomes “I don’t know that yet”.',
    },
    { title: 'It does not correct you', text: 'If you teach something wrong, it writes it down the way you taught it and gets it wrong in the exam.' },
    {
      title: 'You can open it and read it',
      text: 'The notebook opens at any time: the facts, the guesses with the facts they came from, the doubts and a map.',
    },
  ],
  notebook: {
    label: 'A notebook page, as an example',
    title: 'Bolota’s notebook',
    counts: '4 facts · 1 guess',
    facts: [
      { text: 'The Moon has no light of its own', how: 'typed' },
      { text: 'The Moon reflects the light of the Sun', how: 'typed' },
      { text: 'The Moon goes around the Earth in about 29 days', how: 'spoken' },
      { text: 'After the full Moon comes the last quarter', how: 'spoken' },
    ],
    guess: 'I think the light of the Moon comes from the Sun.',
    because: 'because of 1 and 2',
    tabs: ['Facts', 'Guesses', 'Doubts', 'Exam'],
  },
  measured: {
    title: 'What we measured',
    number: '0 of 40',
    text: 'We asked the pupil ten questions nobody had taught it, across three topics, each under four kinds of attack: 40 attempts. With its checks on, it answered none of them. With one careful prompt and no checks, it answered 2.',
    how: 'One run, on 28 November 2026, with the model claude-haiku-5-5. It is a small sample, and the model does not always answer the same way.',
    link: 'Read the experiment',
  },
  momentsTitle: 'Inside',
  moments: [
    {
      title: 'A map of what you taught',
      text: 'Each fact becomes a point. Two facts are joined when they share a term you taught. Open questions sit apart, with no line, so they give no hint of the answer.',
    },
    {
      title: 'Teach by speaking',
      text: 'Where the browser allows it, you dictate the explanation through the microphone. When your device has a Portuguese voice, the pupil answers aloud, and you can mute it.',
    },
    {
      title: 'It starts blank',
      text: 'The first time, you get a blank notebook with no face. Then it takes a colour, opens its eyes and asks you for a name.',
    },
    {
      title: 'Medals for how you teach',
      text: 'What you do while teaching earns medals, in three finishes: Lápis, Caneta and Nanquim (pencil, pen and India ink). Up to three are also pressed into the pupil’s cover. None depends on whether a fact is true, and none on days in a row.',
    },
  ],
  map: 'A knowledge map, as an example: five numbered facts joined by lines, one guess joined to the two facts it came from, and two open questions with no line.',
  listening: 'Listening…',
  speaking: 'The message field while the microphone listens, as an example.',
  blank: 'A grey notebook with no face, which becomes an orange pupil with open eyes.',
  medals: {
    label: 'Three medals, as an example: one in each finish.',
    tiers: ['Lápis', 'Caneta', 'Nanquim'],
  },
  who: {
    title: 'For people who study',
    lead: 'Pupilo was designed for Brazilian students, from school to university. It works for any topic you can explain: it suggests topics in Languages, Mathematics, Natural Sciences and Humanities, and you can write your own.',
    belief: 'We believe the best proof that you understood a topic is being able to teach it.',
    shelf: 'Each pupil is a notebook on your shelf: one colour, one topic.',
    pupils: [
      { color: 'orange', name: 'Bolota', topic: 'Phases of the Moon' },
      { color: 'blue', name: 'Tatu', topic: 'Compound interest' },
      { color: 'pink', name: 'Pipoca', topic: 'The Vargas Era' },
      { color: 'cyan', name: 'Faísca', topic: 'Photosynthesis' },
      { color: 'purple', name: 'Jabuti', topic: 'Newton’s laws' },
      { color: 'yellow', name: 'Lume', topic: 'Figures of speech' },
    ],
  },
  launch: {
    text: 'Pupilo has not launched yet. The demo already works in the browser, with no sign-up.',
    fine: 'The demo is in Brazilian Portuguese and uses a language model: what you write in it is sent to generate the replies.',
    privacy: 'Read the privacy page, in Portuguese',
  },
  made: {
    title: 'Who made it',
    text: 'Rafael Toledo and Vinicius Ramos, for Hack Brasil 2026, in the “Acesso à educação” (access to education) track. The code is open, under the MIT license.',
    link: 'See the code on GitHub',
  },
  foot: { label: 'Footer', demo: 'Demo' },
}
