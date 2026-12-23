import type { ReactNode } from 'react'

export interface Guide {
  slug: string
  title: string
  summary: string
  body: ReactNode
  /** Leads into the link to the planner. */
  closing: string
}

export const GUIDES: Guide[] = [
  {
    slug: 'active-recall',
    title: 'Active recall',
    summary: 'Close the book and try to remember. It feels harder than rereading, and it works better.',
    closing: 'Pick one topic to try this on. The planner will give it a time slot.',
    body: (
      <>
        <p>
          Active recall means pulling information out of your memory instead of putting it in again. You close your
          notes, ask yourself a question and try to answer it. Then you check.
        </p>
        <p>
          Most of us revise the other way round. We reread the chapter, highlight a few lines and feel that it's going
          in. The trouble is that recognising something on the page is much easier than remembering it without the page.
          An exam asks for the second one, so that's the one to practise.
        </p>
        <h2>How to do it</h2>
        <ol>
          <li>Read a short section of your notes, about a page. Read to understand it, not to memorise it.</li>
          <li>Close the notes and put them out of sight.</li>
          <li>Write down everything you can remember, in your own words. Diagrams and messy lists are fine.</li>
          <li>Open the notes and compare. Use a different colour to add what you missed.</li>
          <li>Close them again and try only the parts you missed.</li>
        </ol>
        <p>That fits comfortably into one 25-minute session.</p>
        <h2>Other ways to test yourself</h2>
        <ul>
          <li>
            <strong>Past papers.</strong> The closest thing to the real exam. Try a question before looking at the mark
            scheme, even if you feel unsure.
          </li>
          <li>
            <strong>Flashcards.</strong> Good for definitions, dates, formulas and vocabulary. Say the answer before you
            turn the card over.
          </li>
          <li>
            <strong>Teaching.</strong> Explain the topic aloud to a friend, a relative or an empty chair. You'll notice
            quickly where the explanation runs out.
          </li>
          <li>
            <strong>Headings as questions.</strong> Turn “Causes of the First World War” into “What caused the First World
            War?” and answer it.
          </li>
        </ul>
        <h2>When you can't remember much</h2>
        <p>
          A nearly blank page is normal, especially the first time. It doesn't mean you're bad at the subject. It shows
          you exactly which parts to look at next, which rereading never does. Give yourself a proper moment to think
          before checking, because the effort of searching is the useful part.
        </p>
        <p>
          If nothing comes at all, the topic may need learning before it needs testing. Go back to your notes, a video or
          your teacher, and return to recall afterwards.
        </p>
        <h2>One thing to watch</h2>
        <p>
          Always check your answers. Practising a mistake makes it stick too. If you got something wrong, write the right
          version in full and come back to it on another day.
        </p>
      </>
    ),
  },
  {
    slug: 'spaced-repetition',
    title: 'Spaced repetition',
    summary: 'Several short visits to a topic on different days beat one long one.',
    closing: 'The planner spreads repeat sessions across different days for you.',
    body: (
      <>
        <p>
          Spaced repetition means coming back to a topic several times, with gaps in between. Three short sessions on
          three different days will usually do more for you than the same amount of time in one evening.
        </p>
        <p>
          The reason is forgetting. When you learn something new, it starts to fade. If you return just as it's getting
          hazy, you have to work a little to bring it back, and that work makes the memory stronger. If you return five
          minutes later, there's nothing to work at.
        </p>
        <h2>What it looks like</h2>
        <p>Say you have two weeks until a biology exam and photosynthesis is a weak spot. You could:</p>
        <ul>
          <li>study it properly on Monday</li>
          <li>test yourself on Wednesday, without notes</li>
          <li>test yourself again the following Monday, concentrating on what you missed.</li>
        </ul>
        <p>
          The exact gaps don't need to be perfect. A day or two at first, then longer, is a sensible pattern. If your
          exam is close, use shorter gaps. Any gap is better than none.
        </p>
        <h2>Give weak topics more visits</h2>
        <p>
          You don't need to repeat everything equally. Something you already know well might need a single check before
          the exam. Something that confuses you deserves several sessions. Being honest about which is which saves a lot
          of time, and it's tempting to get this wrong, because revising what you're good at feels nicer.
        </p>
        <h2>Make each visit count</h2>
        <p>
          Begin every return session by testing yourself before you open your notes. Write down what you remember, answer
          a past question or go through some flashcards. Then spend the rest of the session on the gaps. If you only
          reread the same page each time, you lose much of the benefit of spacing.
        </p>
        <h2>It will feel slower</h2>
        <p>
          Cramming feels good at the time because everything is fresh. Spacing feels worse, because each time you come
          back you've forgotten some of it. That's expected, and it's a sign the method is doing its job. Judge it by what
          you can remember next week, not by how smooth tonight felt.
        </p>
        <h2>If you've left it late</h2>
        <p>
          You can still space things out over a few days. Even splitting a topic between this evening and tomorrow morning
          helps. Start with the topics that are both weak and likely to come up, visit each one briefly, and go round
          again.
        </p>
      </>
    ),
  },
  {
    slug: 'revision-timetable',
    title: 'Making a revision timetable',
    summary: 'How to build one you can keep to, including on the weeks that go wrong.',
    closing: 'The planner does the arranging for you. All it needs is your exams, topics and free time.',
    body: (
      <>
        <p>
          A good revision timetable answers one question: what should I do now? It doesn't need colour coding or a slot
          for every hour. It needs to be realistic enough that you'll still be using it next week.
        </p>
        <h2>1. Write down your dates</h2>
        <p>
          List every exam and deadline in order. This alone often makes things feel calmer, because a list is smaller than
          a worry.
        </p>
        <h2>2. Break subjects into topics</h2>
        <p>
          “Revise chemistry” is too big to start. “Balancing equations” isn't. Use your syllabus, your textbook's contents
          page or your class notes to split each subject into pieces you could study in a session or two.
        </p>
        <h2>3. Rate each topic</h2>
        <p>
          Mark each one weak, okay or strong. Go with your first reaction. If you're not sure, try a question on it and
          see. Weak topics should get the most sessions, and strong ones just need a check.
        </p>
        <h2>4. Be honest about your time</h2>
        <p>
          Look at a normal week, including school, work, travel, meals, sport and seeing friends. How much is really left
          on a Tuesday? If the answer is 40 minutes, plan for 40 minutes. A small plan you follow beats a big one you
          abandon. Keep at least one lighter day if you can.
        </p>
        <h2>5. Fill in the sessions</h2>
        <ul>
          <li>Put nearer exams and weaker topics first.</li>
          <li>Keep sessions short, around 25 minutes, with a break between them.</li>
          <li>Mix two or three subjects in a day so you don't get stale.</li>
          <li>Spread repeats of the same topic over different days.</li>
          <li>Leave some space near the end for whatever takes longer than expected.</li>
        </ul>
        <h2>When you miss a day</h2>
        <p>
          You will, and so does everyone. Don't try to do two days' work tomorrow. Move the missed sessions to the next
          free spaces and carry on. A timetable is a tool for deciding what comes next, not a record of whether you've
          been good.
        </p>
        <h2>When it doesn't all fit</h2>
        <p>
          Sometimes there's more to cover than time to cover it. It's better to know early. Either find a little more time
          or choose what to leave out, starting with topics you already know well or that are unlikely to carry many
          marks. Choosing on purpose is much better than running out of time by accident.
        </p>
      </>
    ),
  },
  {
    slug: 'beating-procrastination',
    title: 'Beating procrastination',
    summary: "You don't need to feel ready. You need a first step small enough to take.",
    closing: 'If deciding what to do is what stops you, let the planner decide.',
    body: (
      <>
        <p>
          Putting off studying rarely means you're lazy. More often the task feels too big, too vague or a bit
          frightening, and doing something else makes that feeling go away for a while. So the fix isn't to tell yourself
          off. It's to make starting easier.
        </p>
        <h2>Make the first step tiny</h2>
        <p>
          Don't aim to “do history”. Aim to open your notes and write down three things you remember about one topic. Tell
          yourself you can stop after five minutes. Starting is usually the hardest part, and once you've begun, carrying
          on often feels easier than you expected. If you do stop after five minutes, that's still five minutes more than
          before.
        </p>
        <h2>Decide in advance</h2>
        <p>
          If you sit down without knowing what to study, you have to make a decision before you can begin, and that's an
          easy moment to pick up your phone instead. Choose the topic the night before, along with a time and a place.
          “After dinner, at the kitchen table, quadratic equations” leaves nothing to argue with.
        </p>
        <h2>Change what's around you</h2>
        <ul>
          <li>Put your phone in another room, not just face down on the desk.</li>
          <li>Close the tabs you don't need.</li>
          <li>Get your book, pen and water ready before you sit down.</li>
          <li>If home is noisy, try a library or an empty classroom.</li>
        </ul>
        <p>It takes less willpower to remove a distraction once than to resist it all evening.</p>
        <h2>Use a timer</h2>
        <p>
          Set it for 25 minutes and work on one thing until it ends. Then take a real break: stand up, stretch, get a
          drink. A finish line makes an unpleasant task easier to bear. If 25 minutes sounds like too much today, try ten.
        </p>
        <h2>Let it be rough</h2>
        <p>
          Sometimes we put things off because we want to do them well. Give yourself permission to do them badly first.
          Messy notes, half-remembered answers and wrong guesses all count as studying. You can improve something that
          exists.
        </p>
        <h2>Be kind about yesterday</h2>
        <p>
          If you didn't study yesterday, you can't change it, and feeling guilty tends to make the task even less
          appealing. Just pick the next small thing.
        </p>
        <p>
          If you're finding it hard to start almost everything, or you feel low or anxious a lot of the time, talk to
          someone you trust, such as a teacher, a family member or a doctor. You don't have to sort that out alone.
        </p>
      </>
    ),
  },
]
