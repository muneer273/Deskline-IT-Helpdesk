# Local validation

The project was built and executed in the development environment on 30 December 2026.

| Check | Result |
| --- | --- |
| ASP.NET Core build and xUnit | 9 tests passed |
| API integration on SQLite | 22 assertions passed |
| API integration on PostgreSQL 17.12 | 22 assertions passed |
| React TypeScript production build | Passed |
| Playwright Chromium | 2 scenarios passed |
| NuGet dependency audit | No known vulnerable packages reported at test time |
| npm production dependency audit | No known vulnerabilities reported at test time |

The browser tests covered administrator ticket creation, assignment, status change, commenting and search, plus requester visibility restrictions. The API smoke tests explicitly exercised unauthorized access, cross-user ticket access, role changes and expired-role token rejection.

The actual Docker Compose deployment and hosted GitHub Actions workflow were not executed in this environment. PostgreSQL connectivity was tested directly against a local PostgreSQL 17.12 instance; Docker configuration is provided for local use. Test results reflect the code and dependency versions at the time of validation, not an ongoing security guarantee.
