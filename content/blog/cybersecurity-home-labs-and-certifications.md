---
title: Why I pair cybersecurity certifications with home labs
date: 2026-12-28
summary: A Windows sign-in example shows how to turn certification study into an investigation you can explain in an interview.
cover: /blog/images/cybersecurity-home-lab.webp
coverAlt: Two monitors displaying log activity beside an open notebook on a home lab desk.
---

Studying for CompTIA CySA+ gave me a framework for triaging alerts. In my Windows domain home lab, I used Splunk to review authentication activity and see what I could actually tell from the logs. The useful part was slowing down and asking which details would change my decision.

## Follow one sign-in alert

Imagine your lab logs show five failed sign-ins followed by a successful one. It could be someone mistyping a password, or it could be account misuse. Before deciding, I’d check whether the events involved the same account, where the attempts came from and whether the successful sign-in came from a device the user normally uses.

Five failures and a success tell you what happened in the logs. They leave open who was at the keyboard. If the source were unfamiliar and I couldn’t verify the sign-in with the user, I’d escalate it for follow-up and include the timestamps and device details I had.

## Keep a short investigation note

After a lab session, write down the alert, the evidence you checked and why you would escalate it or close it. A simple timeline and one screenshot using test data are enough to show how you got there. Label the write-up as a home lab when you share it on your portfolio.

That gives you a concrete answer when an interviewer asks how you’d handle a suspicious sign-in. You can walk them through what you saw, what you checked next and what would have changed your decision.

Pick one topic from your next study session and turn it into a small lab. By the end, aim to have a decision you can explain in your own words.
