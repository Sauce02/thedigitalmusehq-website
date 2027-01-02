---
title: "How to write a one-page monthly report that people read"
description: "What to put in a one-page monthly report for a client or manager, why averages mislead, what to write in a bad month, and six checks before you send it."
category: "Freelancing"
date: 2027-01-02
featured: false
relatedProducts: ["monthly-report-dashboards", "excel-job-task-training", "one-person-business-hq"]
keyPoints: ["Write the first sentence last, and put the most important change in it.", "Show this month, last month and the target next to each other.", "Use the median when one extreme case pulls the average up.", "End with what you need from the reader, and by when."]
---

Most monthly reports show everything that was counted and leave the reader to find the point. Your client or manager has about a minute. Give them one page that answers three questions. Did it go well? Why? What happens now?

## The five parts

**1. Two sentences at the top.** What changed, and what you want to do about it. Write them last.

> We answered 412 tickets in June, 9% more than in May, and the first reply took longer than our target. Two people were away, and I suggest we move one person from chat to email in the second week of July.

**2. Four to eight numbers.** Each with last month and the target beside it. A number alone says nothing.

| | This month | Last month | Target |
| --- | --- | --- | --- |
| Tickets answered | 412 | 378 | none |
| First reply, median | 5.2 hours | 3.9 hours | 4 hours |
| Solved within two days | 81% | 86% | 85% |

**3. One chart.** Choose the number that needs explaining. Two small charts are the limit for one page.

**4. What is behind it.** Two or three causes you can support. If you don't know, write "we don't know yet, and will look at it by the 10th".

**5. What is next, and what you need.** One line each: the task, the person, the date. Decisions you are waiting for belong here, in bold.

For a client who pays for a package of hours, add one line: the hours agreed, used and left.

## Average or median?

Take ten tickets and the hours until the first reply:

1, 1, 2, 2, 3, 3, 4, 5, 6, 73

The average is **10 hours**. The median, the middle of the sorted list, is **3 hours**. Nine customers waited six hours or less, and one waited three days.

"Ten hours" describes nobody. Report the median, and report the 73 separately, because that customer deserves a sentence of their own.

In Excel these are `=AVERAGE(A2:A11)` and `=MEDIAN(A2:A11)`.

## Say how you counted

Two people can get different numbers from the same list. Reply times are a good example. Zendesk, a help desk program, stores the first reply time twice, in calendar hours and in business hours. A question from Friday evening that is answered on Monday morning looks terrible in the first and fine in the second.

Choose one way, write it in small letters under the table and keep it. If you have to change it, recalculate last month as well, or the comparison is false.

## In a bad month

Say it in the first sentence. Then the reader hears it from you.

- **Weak:** "June brought some challenges with response times."
- **Better:** "We missed our reply target in June: 5.2 hours instead of 4."

Then give the cause without blaming a person, what you have already done, and the date when you expect to see a change. Don't hide a bad number in a long table. Somebody will find it, and after that they will look for others.

Be just as careful in a good month. If sales rose in December, was it your work, or December? "Sales rose 12%, as they did last December" is the sentence people trust.

## Six checks before you send it

Small mistakes cost more trust than bad results. Most of them come from pasted data.

1. **Count the rows.** Does the list have as many lines as the export?
2. **Look for duplicates.** The same ticket or invoice twice?
3. **Check the dates.** Is everything from this month? Did 03/04 turn into the 4th of March or the 3rd of April?
4. **Find numbers that are text.** If a sum looks too low, this is a common reason. Text usually sits at the left of the cell.
5. **Test one total by hand** or with a calculator.
6. **Read the first two sentences aloud** and compare each number with the table.

Send the page as a PDF, and write the two sentences from the top in the email too. Some people will only read those, and now that is enough.

## A routine that takes an hour

Use the same page every month and change only the numbers and words. Keep a short list during the month of things that were unusual: a holiday, a broken form, a big order. On the last day you will not remember why the 14th was strange.

If you work for clients, agree at the start what the report will show and when it comes. Do it together with the other steps in our [onboarding checklist](/journal/freelance-client-onboarding-checklist/).

## Source

- [Zendesk, Understanding ticket reply time](https://support.zendesk.com/hc/en-us/articles/4408821871642-Understanding-ticket-reply-time), read in December 2026.

All numbers in this article are invented examples. The five parts are our own advice. We sell report workbooks and Excel training, and nothing in this article needs them.
