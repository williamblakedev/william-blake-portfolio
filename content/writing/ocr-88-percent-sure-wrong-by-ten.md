---
title: The OCR was 88% sure. It was wrong by a factor of ten.
description: Why I measure how often a document reader is wrong without saying so, and what it took to get that to zero on 300 synthetic scans.
published: 2026-12-29
updated: 2027-01-01
tags: AI, OCR, Testing
figure: 88%
search: Why OCR confidence scores don't catch wrong numbers
---

A scanned lab report says urea is 4.5. The OCR read 45 and gave it a score of 88%.

Nothing about that looks broken. It's a number, in the right column, with the right unit. If the next step is a language model, it will copy 45 into your database and quote the page to prove it, because 45 is what the page now says.

I've been building [Clinx](https://github.com/williamblakedev/Clinx), which turns lab reports into structured data. This is the problem I ended up building it around. You can [try to spot the mistake yourself](https://williamblake.dev/clinx#/challenge).

## Accuracy was the wrong number

My early benchmark gave three Claude models the same score: 269 out of 270. The one miss was an OCR error, a white cell count of 5.1 read as 54.

That looks like a finished project. But nobody would have known which one of the 270 was wrong.

So I stopped asking how accurate it is, and started asking: of the values it says you can skip, how many are wrong? I call that the silent error rate. It needs a second number beside it, the share of values that skip review, because a tool that flags everything has no silent errors and no use.

## The score doesn't save you

The obvious fix is to trust only high scores. On 160 synthetic scans, I let through every row the OCR was at least 80% sure of:

| Rule | Rows skipped | Wrong |
|---|---|---|
| Score of 80 or more | 848 | 29 |
| + two readings agree | 633 | 4 |
| + decimals fit the range | 573 | 0 |

Raising the cut-off to 90 still left 12 wrong rows out of 532. The commonest confident mistake was a lost decimal point, and OCR has no reason to doubt a clean-looking 45.

Two things worked better than the score.

**Read it twice.** I prepare the page two different ways and run OCR on both. If the readings differ anywhere on a row, a person checks it.

**Use what's already on the page.** Lab reports print a normal range beside each result. If the range is 3.2-7.7 and the value is 45, a decimal has probably gone missing.

Neither needs a model. I've since trained [a small one that looks at the pixels](/writing/detect-ocr-misread-numbers), as a separate experiment.

## Then a test I could only take once

I tuned on one set of scans and wrote the target down before opening another: at most 1% of skipped rows wrong, counted at the top of the 95% interval. The second set had fonts and damage I hadn't used.

On those 300 scans, 1,443 of 4,669 rows skipped review and none were wrong. The interval tops out at 0.27%, if you treat rows as independent.

I did tighten the rule once afterwards, and the table above uses the tighter version. Running the current code on the same 300 scans lets 1,357 rows through (29%), and still none are wrong. That's a repeat, not a second blind test.

I count whole rows, because that's what a person checks. Counting single values in the repeat, 1 of the 13,056 that weren't flagged was wrong. Its row went to review for another reason, but nothing pointed at the bad value.

## What that doesn't prove

- **There isn't a real scan in there.** I generated all of them, and real ones will be stranger.
- **It tests the checks, not the AI.** A simple stand-in copied the OCR text. I ran out of API credit after 10 scans with a real model. None of the 57 rows it let through were wrong, but that's too few to say much.
- **It only skips 31%.** On shadowed pages it was 9 rows in 1,039, which is no help at all.
- **The stand-in missed 1,100 rows completely.** A missing row isn't a silent error by my definition, but someone still has to notice it.
- **I can't score New Zealand and UK test names yet.** Clinx also suggests standard lab codes, and nobody qualified has checked my answer key for those names.
- **I haven't timed anyone using it.** I think it's faster than typing. I don't know that.

## What I'd reuse

- Count the errors nobody was told about, and always show how much was let through.
- Don't ask the thing that made the mistake how sure it is. Find a second source, even a crude one.
- Look for checks the document already contains. Ranges, totals and dates are free.
- Write the target down before you open the test set.
- Publish the misses next to the result.

The code, the benchmarks and the saved model replies are [on GitHub](https://github.com/williamblakedev/Clinx), and the checks run without an API key. The scan test has its own command in the README.
