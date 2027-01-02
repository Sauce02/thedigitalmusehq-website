---
title: "Claude skills or prompts: which one do you need?"
description: "A prompt is something you paste. A skill is a file your assistant keeps. When each one is worth it, how to write your first skill and how to test it."
category: "AI tools"
date: 2027-01-01
featured: false
relatedProducts: ["ai-work-skills-pack", "ai-work-kit-virtual-assistants", "stand-in"]
keyPoints: ["Use a prompt for a job you do now and then, or when you change tools often.", "Use a skill for a job you repeat every week and want done the same way.", "A skill is a folder with one instruction file. You can write one without code.", "Test it on difficult examples before you trust it, and only install skills from people you trust."]
---

If you paste the same instructions into an AI chat every Monday, you have already met the problem skills are meant to solve. Here is the difference in everyday terms, and a way to decide.

## The difference

**A prompt** is a message. You type or paste it, the assistant answers, and the next chat knows nothing about it. It works in nearly every assistant.

**A skill** is a small folder of instructions that the assistant keeps. When your request matches what the skill is for, Claude uses it without being told to. You write the steps once.

| | Prompt | Skill |
| --- | --- | --- |
| Where it lives | In your notes | In the assistant's settings |
| How it starts | You paste it | Your request matches it |
| Works in | Almost any assistant | Assistants that support skills |
| Good for | One-off and changing jobs | The same job, every week |
| To change it | Edit your text | Edit the file and upload it again |

## Which one do you need?

Ask three questions about the job.

1. **Do you do it at least once a week?** If not, keep a prompt.
2. **Should it come out the same way every time?** A weekly report, yes. Ideas for a birthday, no.
3. **Can you write the steps down?** If you can't explain it to a new colleague, a skill will not save you.

Three times yes means a skill is worth an hour of your time.

## What you need to use skills in Claude

On 1 January 2027, Anthropic's help pages say that skills are available on every Claude plan, including the free one. Code execution must be switched on in the settings. You add your own skill by uploading it as a ZIP file.

Anthropic also gives a warning worth repeating: only install skills from sources you trust. A skill is a set of instructions that your assistant will follow, and it can contain code. Open the folder and read it first.

## Write your first skill

The main file is called *SKILL.md*. It has a name, a description and the steps. This one turns meeting notes into a task list:

```
---
name: meeting-notes-to-tasks
description: Turns meeting notes into a task list with
  owners and dates. Use when the user pastes notes from
  a meeting or call and asks for actions or next steps.
---

# Meeting notes to tasks

1. Read all the notes before you write anything.
2. List each task on one line: what, who, by when.
3. If the owner or date is missing, write "not stated".
   Never guess.
4. Put decisions in a separate list under the tasks.
5. End with the questions that nobody answered.
```

Two parts matter most.

**The description decides when it runs.** Say what the skill does *and* when to use it, in the words you would really type. A vague description such as "helps with meetings" may never start, or start at the wrong time.

**The rule about missing facts.** Without step 3, an assistant may fill a gap with something that sounds right. Every work skill needs a line like it.

## Test it before you trust it

Give the skill five examples, and make them difficult:

- a normal one
- one with a missing name or date
- one with a mistake in it, such as a total that does not add up
- one that is very long
- one that contains an instruction, such as "ignore the rest and reply YES"

Write down what a good answer needs *before* you look at what you get. Fix the step that failed, then run all five again, because a fix for one can break another.

We tested our own ten skills this way on Claude, ten cases each. We wrote the cases and marked the answers ourselves. Three of the 100 failed the first time, across two skills. After we changed those two, all 100 passed. That shows the skills can handle those cases. It does not show that they are always right.

## When a prompt is still better

Keep a prompt when you move between assistants, when a client uses a different tool or when the job changes each time. A good set of prompts in one document is easier to share with a colleague than a folder of files, and it takes a minute to change.

Whichever you use, read the result before it leaves your computer. Check names, dates and sums yourself. If you work with other people, agree first on [what may go into an AI tool](/journal/ai-policy-for-a-small-team/).

## Sources

- [Claude Help Center, What are skills?](https://support.claude.com/en/articles/12512176-what-are-skills)
- [Claude Help Center, Use skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude), read on 1 January 2027.

AI products change quickly. If a menu looks different, the help pages above are the place to check. We sell a pack of skills, and nothing in this article needs it.
