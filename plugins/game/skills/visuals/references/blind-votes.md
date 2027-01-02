# Blind votes and visual drift

Use this when a change is a close call, when polish runs for many rounds, or when several
agents change the look. An obvious fix, such as a missing texture, needs one reviewer. What
the owner chose ships without a vote.

Adapted from [Making games with Grok 5](https://github.com/fatih/grok-5-gamedev) by
`Fatih Arslan`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), condensed and changed.
The evidence is one project, so treat the numbers as starting points.

## Why winning rounds can make the game worse

Agent judges lean toward brighter, sharper, higher-contrast images. When each round is
compared only with the one before it, every step can win while the sum turns harsh. Three
guards stop this:

- **Show the target.** Give each judge pictures of the look the owner likes, and ask which
  version is closer to it, not which is better.
- **Compare with the start.** Every few rounds, put the current build against the first one.
- **Hold one or two whole-frame numbers,** such as average brightness and local contrast in
  fixed views. Flag many small steps in the same direction, not only one large step.

If the look has drifted, switch groups of changes off one at a time to find the cause. Keep
fixes that did not change the look.

## Run a vote

1. Write the question, the defect to look for, and the pass rule before you capture.
2. Let someone other than the author pick the scenes, with some seeds the author never
   used. Use the same machine, size, and quality, and freeze everything except the change.
3. Use whole frames from the play camera. Crops find faults but do not decide. Match average
   brightness for light changes, and use aligned sequences for motion.
4. Hide which build is which, swap sides between judges, and add one pair of identical images.
5. Start at least three fresh judges with about ten pairs each. They answer A, B, or same,
   with a confidence and one line of reason.
6. Keep the new version when it has more than two thirds of the votes and no scene type
   loses. "Same" counts against a new look. For a bug fix or a speedup, a tie is enough.

Drop a judge who almost always picks one side. If half of them are confident about the
identical pair, the vote is noise, so run it again. Three judges for each change cost real
tokens: screen two or three bold candidates with one critic first, and vote only on the
finalist. Use your main model, because this is a vision task.

## Write the question well

- Describe the target and both ways to miss it, such as harsh contrast and a gray veil.
- Test the question first. It must prefer the references and reject an over-sharpened copy
  and a blurred copy.
- Fit it to the change. A brief that praises warm light will vote against a green spell.

## Read the result

- Open the worst loss and read the tally by scene type. A split often means the change helps
  in one place, so ship it there only.
- Give each part of a bundle its own switch. A good part can hide a bad one.
- **A critic's fix is a guess.** Trust the defect after you confirm it in the capture, and
  test the proposed fix like any other change.
- Tell critics what is intended, such as hit stop, and what is settled, so that they do not
  reopen it.
- Measurements catch breakage and votes judge looks. A better number does not overrule a lost
  vote, and the owner overrules both.
- Record rejected ideas with their result.
