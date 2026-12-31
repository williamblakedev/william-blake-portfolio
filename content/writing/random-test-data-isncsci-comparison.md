---
title: 133,332 random test cases found nothing. Realistic ones did.
description: Comparing two versions of a spinal cord injury algorithm on 399,996 generated exams, and why fully random inputs missed every single difference.
published: 2026-12-28
tags: Testing, Fuzzing, JavaScript
figure: 133,332
search: Why random test data misses what realistic data finds
---

I wrapped someone else's medical algorithm in a small tool, and I wanted to know what would change if I upgraded it. So I ran the old and new versions against the same 399,996 generated exams and compared the results.

They disagreed 1,493 times. The part I didn't expect was where. A third of those exams were completely random, and they found nothing at all.

## What I was comparing

ISNCSCI is the standard exam for classifying a spinal cord injury. It has 132 scores for touch, pin prick and muscle strength, and fixed rules turn them into a level and a grade. The Praxis Spinal Cord Institute publishes [an open-source implementation](https://github.com/praxis-isncsci/algorithm), and my [isncsci-mcp](https://github.com/williamblakedev/isncsci-mcp) server passes exams to it.

The version on npm is 2.0.6. The main branch has been refactored since then. My server is pinned to 2.0.6, so nothing changes until I choose to move, and I'd rather know what I'm choosing.

Reading the diff wasn't going to settle it. The refactor moves a lot of logic around, and the rules are fiddly enough that I wouldn't trust myself to spot a change in behaviour by eye.

## Let the old version be the expected answer

The hard part of testing an algorithm like this is knowing the right answer. I'm not a clinician, so I can't write thousands of expected results.

Comparing two versions gets around that. Give both the same input, and the old output is the expected one. A difference isn't necessarily a bug, but it's something a person should look at. This is usually called differential testing, and it suits refactors, where the whole promise is that nothing changes.

## Three kinds of exam

I generated the exams in three equal groups:

- **Random:** every score picked at random from the values the algorithm accepts.
- **Injury at a level:** normal down to some level and zero below it, with up to four scores changed on each side.
- **Nearly normal:** every score normal, with up to four changed on each side.

In all three groups, the two anal exam findings (voluntary contraction and deep pressure) were picked at random.

Here's what came back:

```text
Group                Exams     Differences
Random               133,332   0
Injury at a level    133,332   331
Nearly normal        133,332   1,162
```

If I'd stopped at random inputs, I'd have had 133,332 passing comparisons and the wrong conclusion.

## Why random missed it

Every difference was in the motor zone of partial preservation, on the left or the right. In every case, the only thing that changed was an asterisk, which marks a result affected by something other than the spinal cord injury. The level and the grade never changed in these exams.

I'd already [traced the cause for one example](https://github.com/praxis-isncsci/algorithm/issues/54). The code looks for an unbroken run of normal levels. The old version ended that run at a level with no key muscle, such as S2. The new one carries on through it.

The random exams did run the changed code. Its answer just never reached the result. It only shows up when the motor zone of partial preservation includes a level with no key muscle, such as S3, and in my random exams that never happened.

That's the trap. The inputs were valid and the changed line ran, so it would have counted as covered. The lines that use its answer to add the asterisk never ran at all.

Real exams have structure. Scores tend to be normal above an injury and reduced below it. The generators that copied that shape, even crudely, produced results where the change could show.

## Make the run repeatable

"I ran some random tests and saw a difference" isn't much use to a maintainer. I used a small seeded generator, so the same seed always gives the same exams:

```js
const pick = (values) => values[Math.floor(random() * values.length)];

for (let changes = Math.floor(random() * 5); changes > 0; changes--) {
  const test = pick(["motor", "lightTouch", "pinPrick"]);
  exam[test][pick(levelsFor(test))] = pick(scoresFor(test));
}
```

That's simplified. The [full script](https://github.com/williamblakedev/isncsci-mcp/blob/main/scripts/compare-versions.mjs) takes the paths to two builds, a seed and a number of exams. The results above are seeds 1 to 4, with 99,999 exams each.

An earlier comparison I ran, with a different generator, found 206 differences in 366,877 exams. The rate depends heavily on how you build the inputs, so don't read either number as how often a real exam would be affected. All it says is that the behaviour changed.

## What I still don't know

I can't tell which version is right. That's a clinical question, so I [asked the maintainers](https://github.com/praxis-isncsci/algorithm/issues/54) and I'm staying on 2.0.6 for now. My server is for education and software testing, not clinical use, but I still don't want results to shift without a reason I can explain.

## What I'd reuse

- When you can't write the expected answers, compare against the version you already trust.
- Count results per generator. One total would have hidden that a third of my tests never turned up this change.
- Start from a realistic input and change a few things, as well as going fully random.
- Seed it, so anyone can get the same failure.
- Report a difference as a question. The new behaviour might be the fix.
