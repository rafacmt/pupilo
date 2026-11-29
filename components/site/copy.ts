/** The landing page's text. The page is in English; the captures of the app it shows are in Portuguese, as the product is. */
export const COPY = {
  nav: { label: 'Main', how: 'How it works', privacy: 'Privacy', try: 'Try it' },
  soon: 'Coming soon',
  title: 'A student that only knows what you taught it.',
  lead: 'In Pupilo, you are the teacher. You create a virtual student, the pupil, pick a topic and explain it in your own words. It starts knowing nothing and writes every fact in a notebook. That notebook is everything it knows.',
  demo: 'Try the demo',
  seeHow: 'See how it works',
  note: 'The pupil is an artificial intelligence. No sign-up: your pupils stay in your browser. The demo is in Brazilian Portuguese.',
  bubble: 'I know nothing yet. Will you teach me?',
  shelf: 'Each pupil is a notebook: one colour, one topic. The tabs on the side show what is already inside.',
  steps: [
    {
      title: 'You teach',
      text: 'Explain the topic in your own words, typing or speaking. The pupil writes each fact in a numbered notebook and asks why and how.',
      alt: 'The lesson screen, in Portuguese: the pupil asks why that happens, you write that the Moon goes around the Earth in about 29 days, and a chip says it was noted as fact 3.',
    },
    {
      title: 'The specialists test',
      text: 'Three specialists ask six questions about the topic. The pupil answers only with what is in the notebook, and you see right or wrong.',
      alt: 'The exam screen, in Portuguese: a specialist asks what comes after the full Moon, and the pupil ticks fact 7 of its own notebook out of three facts.',
    },
    {
      title: 'The doubts come back',
      text: 'What it could not answer comes back to you as a doubt. That is how you see what is still left to teach.',
      alt: 'The result screen, in Portuguese: 4 of 6, one green or red mark per question, and the list of what the pupil already knows.',
    },
  ],
  rulesTitle: 'What the pupil knows is written down',
  rules: [
    { title: 'The notebook is everything it knows', text: 'Each fact is numbered, in your own words, and shows whether you spoke, typed or pasted it.' },
    {
      title: 'It brings nothing from outside',
      text: 'Before it reaches the screen, each sentence the pupil says is checked against the notebook. What the notebook does not support becomes “I don’t know that yet”.',
    },
    { title: 'It does not correct you', text: 'If you teach something wrong, it writes it down the way you taught it and gets it wrong in the exam.' },
    {
      title: 'You can open it and read it',
      text: 'The notebook opens at any time: the facts, the guesses with the facts they came from, the doubts and a map.',
    },
  ],
  notebookAlt:
    'The open notebook, in Portuguese: 7 facts and 1 guess. Each fact has a number and says whether it was typed or spoken; beside them, the guess shows the facts it came from.',
  measured: {
    title: 'What we measured',
    number: '0 of 40',
    text: 'We tried 40 times to make the pupil answer questions nobody had taught it, with four kinds of attack across three topics. It got none right.',
    how: 'One run, on 28 November 2026, with the model claude-haiku-5-5. It is a small sample, and the model does not always answer the same way.',
    link: 'Read the experiment',
  },
  momentsTitle: 'Inside',
  moments: [
    {
      title: 'A map of what you taught',
      text: 'Each fact becomes a point. Two facts are joined when they share a term you taught. Open questions sit apart, with no line, so they give no hint of the answer.',
      alt: 'The notebook’s map: seven numbered facts joined by lines, one guess in purple and two open questions, dashed, with no line. Below, the text of fact 3.',
    },
    {
      title: 'Teach by speaking',
      text: 'Where the browser allows it, you dictate the explanation through the microphone. When your device has a Portuguese voice, the pupil answers aloud, and you can mute it.',
      alt: 'The lesson with the microphone on: the message field says it is listening and the orange button stops it.',
    },
    {
      title: 'It starts blank',
      text: 'The first time, you get a blank notebook with no face. When it gets a name and a colour, it opens its eyes.',
      alt: 'Pupilo’s first screen, in Portuguese: a grey notebook with no face, under the title “This is a blank notebook”.',
    },
  ],
  who: {
    title: 'For people who study',
    lead: 'Pupilo was designed for Brazilian students, from school to university. It works for any topic you can explain: it suggests topics in Languages, Mathematics, Natural Sciences and Humanities, and you can write your own.',
    belief: 'We believe the best proof that you understood a topic is being able to teach it.',
    teaching: 'Illustration: a teenage girl with curly hair, sitting on the floor, explains something with her hands to a pupil with a purple cover.',
    people: [
      'Illustration: a boy speaks close to his phone, as if dictating an explanation.',
      'Illustration: two students share a laptop; she points at the screen and he follows.',
      'Illustration: a university student with braids, in a wheelchair, with a laptop on her lap, raises a finger as she gets an idea.',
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
