---
title: A small model that spots when OCR misread a number
description: A 327,278-parameter model flags numbers OCR got wrong. It caught 97.9% of misreads on familiar scans and 76% on unfamiliar ones. Here's how it works.
published: 2027-01-01
tags: AI, OCR, Machine learning
figure: 76%
search: How to detect OCR errors in numbers with a small model
---

I trained a small model to check OCR's work on numbers. On scans like the ones it learned from, it caught 97.9% of the misreads. On fonts and damage it had never seen, it caught 76%.

The second number is the one I'd plan around.

The problem is that OCR can read `3.2` as `32` and report high confidence. The result is a perfectly good number, so nothing later in the pipeline has a reason to object. I'd already found that [confidence scores don't catch these](/writing/ocr-88-percent-sure-wrong-by-ten). I wanted to see if something could look at the same pixels and disagree.

## Ask how well the reading fits

The obvious approach is a second OCR engine, and comparing the two answers. This does something slightly different:

```steps
Crop: Take the OCR box for one number, plus a margin.
Read: A small network looks at the pixels. It isn't shown what OCR said.
Compare: Work out how likely the network finds the exact text OCR gave.
Score: A logistic regression turns that, plus OCR's own confidence, into 0 to 1.
```

If the crop shows `3.2`, then `32` is a poor fit, and the score goes up. The network is four convolution layers and a bidirectional GRU, 327,278 parameters in total. It uses [CTC](https://distill.pub/2017/ctc/), which can give a likelihood for any text you ask about, not only its best guess.

It never sees the name of the test or a normal range. That's deliberate. A result that's unusual but true shouldn't be flagged for being unusual.

## Where the data came from

The data is made up, so there's nobody's health information in it: [97,500 numbers on 6,500 invented clinic pages](https://huggingface.co/datasets/williamblakedev/misread-clinical-numbers), damaged to look like poor scans and read by [Tesseract](https://github.com/tesseract-ocr/tesseract) 5.4.0. In 5,285 of them, OCR returned a valid-looking number that isn't the one on the page.

Two test sets were locked before training and scored once. One has new pages in the same style. The other uses five fonts and two kinds of damage, fax and photocopy, that appear nowhere else.

## The results, good and bad

| Standard setting | Familiar scans | Unfamiliar scans |
|---|---|---|
| Readings flagged | 4.6% | 20.5% |
| Misreads caught | 97.9% | 76.0% |
| Flags that were right | 99.2% | 75.1% |
| Caught by checking as many with Tesseract's confidence | 29.6% | 51.9% |
| Lost decimal points caught | 347 of 352 | 193 of 447 |

On unfamiliar scans it still beats OCR's own confidence by a fair way. It also misses more than half of the lost decimal points, which can change a value by ten times or more. Heavy photocopying can erase the point, and then there's nothing left to see.

Tesseract's confidence isn't the best free option, either. Running Tesseract twice and comparing did better. On unfamiliar scans its average precision, which sums up how well the real mistakes rank above the false alarms, was 0.538. Confidence alone got 0.492, and this model got 0.826.

There's a more sensitive setting. It catches 89% on the unfamiliar set, but flags 35.7% of readings to do it, and about half of those flags are wrong.

## Why I wouldn't use it alone

- **All of it is made up.** The pages and the damage are simulated. It hasn't been tested on a real scan.
- **A low score isn't a promise.** On the unfamiliar set, 3.5% of the readings with the very lowest scores were still wrong.
- **It can't see what OCR skipped.** If a number was missed completely, there's no crop to check.
- **It isn't better at reading.** On the unfamiliar set, the network's own reading was right 79.7% of the time, the same as Tesseract's. It's useful as a second opinion, not a replacement.

It's a research demo, not a medical device, so don't use it for clinical decisions.

## Try it, or break it

You can [try it in your browser](https://huggingface.co/spaces/williamblakedev/spot-the-misread). The [model](https://huggingface.co/williamblakedev/misread-number-detector) is Apache-2.0 and comes with the training, generator and evaluation code. To score one crop:

```bash
pip install -r requirements.txt
python detect.py crop.png 32 --confidence 0.93
```

It trained on a CPU in 36 minutes, so you don't need special hardware to have a go.

## What I'd reuse

- Ask a checker how well an answer fits, not only what it would have said.
- Don't show it the answer, or it may learn to agree.
- Lock a test set that looks different from your training data, and quote that result next to the good one.
- Compare against the free options. Here those were OCR's own confidence, and running it twice.
- Count the mistakes that matter separately. An overall 76% would have hidden 193 of 447.
