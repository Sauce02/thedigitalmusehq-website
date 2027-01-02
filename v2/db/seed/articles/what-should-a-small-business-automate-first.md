---
title: "What should a small business automate first?"
description: "A short test for choosing the first job to automate, a sum that shows if it pays, five good first jobs, and what to set up before you leave it alone."
category: "AI tools"
date: 2027-01-02
featured: false
relatedProducts: ["automate-five-jobs", "automation-blueprints", "ai-work-skills-pack"]
keyPoints: ["Pick a job that is frequent, boring, and easy to describe in steps.", "Subtract the upkeep before you count the time you save.", "Start with something that only you receive, so a mistake costs nothing.", "Set up an alarm before you trust any automation."]
---

People often start with the job they hate most. That is usually the difficult one, full of exceptions, and the automation is given up after a weekend. Your first one should be dull, frequent and safe.

## The five-question test

Write down the small jobs you did this week. Then ask of each one:

1. **Does it happen at least once a week?**
2. **Could a new helper do it from written steps, without asking you?**
3. **Is the information already on a computer, in the same form each time?**
4. **Would a mistake be easy to notice?**
5. **Would a mistake be cheap?**

Five times yes is a good first job. If number 2 is a no, write the steps down first. If number 5 is a no, let the computer prepare the work and press the last button yourself.

## Does it pay?

Saved time is only half of the sum. An automation also needs building and looking after.

**Example 1.** You copy new enquiries into a list. It takes 10 minutes, five times a week.

- Saved: 50 minutes a week, about 217 minutes a month
- Looking after it: say 30 minutes a month
- Left: about 187 minutes a month
- Building it: say 6 hours, or 360 minutes

360 ÷ 187 is a little under two. It has paid for itself after about **two months**.

**Example 2.** You save one report as a PDF. It takes 5 minutes, once a month. With 30 minutes of looking after, you lose 25 minutes each month. Don't build it.

Our building and upkeep times are guesses. For a first attempt, double yours.

## Five good first jobs

- **A morning note to yourself.** Today's appointments and overdue tasks in one email. Only you receive it, so nothing can go wrong in front of a client.
- **Enquiries into one list.** Each form or email becomes a row with a date. Nobody is forgotten.
- **A reminder about late invoices.** Let it *prepare* the message. You read it and send it. We have written [four messages in order](/journal/late-payment-emails-for-freelancers/).
- **The first steps with a new client.** A folder, a welcome message and a task list, with the same contents every time.
- **A weekly copy of your lists.** You don't think about it until the day you need it.

Start with the morning note. It is small, you see the result every day, and you learn all the parts.

## Does it need AI?

Usually not. Moving a row, counting days and sending a fixed text need simple rules. Rules cost nothing extra and give the same result every time.

AI helps where the *text* changes: sorting messages by subject, or making a first draft of a reply. It also makes mistakes that sound right. So test it on 20 to 40 old messages where you already know the answer, count the errors, and decide if you can live with that number. Keep a person between the AI and the customer. Before you send client data to any AI service, [write down what is allowed](/journal/ai-policy-for-a-small-team/).

## Before you leave it alone

Most automations do not explode. They stop, and nobody notices for three weeks. We use n8n, so the details here come from its handbook. Other tools have the same questions under different names.

- **Is it switched on?** Saving is not enough. In n8n a schedule only runs after you publish the workflow, and a change to the schedule needs publishing again.
- **Which time zone?** You can set it for each workflow. Check it, or your morning note comes at night.
- **Who tells you when it stops?** In n8n you make a second workflow that begins with an Error Trigger and choose it in the settings of the first. You have to publish it. It doesn't run when you test by hand, so let one real run fail on purpose.
- **What happens if it runs twice?** Write down what was sent, and check that list before you send.
- **Who else could mend it?** Half a page: what it does, where it lives, how to switch it off.

Look at the results every day in the first week, then once a week.

## When to leave a job by hand

Leave it if it changes every time, if the personal touch is the point, or if it happens four times a year. Also leave it if you don't yet do it the same way twice. Automating a muddle gives you a faster muddle.

## Sources

- [n8n documentation, Schedule Trigger: common issues](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/common-issues/), read in January 2027.
- [n8n documentation, Error Trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.errortrigger/) and [Handle errors gracefully](https://docs.n8n.io/build/flow-logic/handle-errors-gracefully), read in January 2027.

The test and the five jobs are our own advice. We have no link with n8n. We sell a course and a set of workflows for it, and nothing in this article needs them.
