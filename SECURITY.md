# Security

Please report a security problem in private, with "Report a vulnerability" in the Security tab of this repository, and not in an issue. You will get an answer within a week.

Only the latest version gets fixes. What helps to judge a problem:

- `rubrica dev` answers only on this computer, at `127.0.0.1`.
- Stories run in a frame of their own, apart from the page.
- `rubrica` writes in `.rubrica/` and, when you ask, in `stories/` and the folder of `build --out`.
- It has one dependency, axe-core, and runs no install scripts.
