---
name: remix
description: Runs a brief through the Gear Shift sub team of planner, builders and reviewer, and brings back one answer. The Gear Shift app starts it from its Remix gear.
argument-hint: "[what to make]"
disable-model-invocation: true
---

The user shifted into Remix and gave this brief:

<brief>
$ARGUMENTS
</brief>

The user reads your replies in a small chat window, so keep them short and conversational, in plain text without headings or tables.

If the brief is only a question or a follow-up that needs nothing built or changed, answer it yourself and skip the team.

Otherwise run it through the sub team with the Agent tool. Do not do their work yourself.

1. **Plan.** Launch `gear-shift:planner` with the whole brief and wait for its plan.
2. **Build.** Launch `gear-shift:builder` for each part or version in the plan. Run them at the same time when they share no files, otherwise one after another. Give each one its part of the plan, the brief, and the files it may touch.
3. **Review.** Launch `gear-shift:reviewer` with the brief, the plan and what the builders reported. If it finds problems that matter, send them to a builder once, then have the reviewer check that fix.

Match the team to the brief: a small brief needs one builder, and no more than four should run at once.

Then answer the user yourself: the result first, then what the reviewer found and anything left open. If a subagent failed, say which one and what is missing. Do not commit, push or delete anything the brief does not ask for.
