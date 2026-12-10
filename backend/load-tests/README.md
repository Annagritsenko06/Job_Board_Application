# Local k6 load tests

The test script sends read-only `GET` requests to `/health` and `/api/jobs`.
It is restricted to local hostnames and is intended for a local development
or coursework environment, not for third-party systems.

Run commands from the repository root in PowerShell. The application must be
running with the backend published on port 3000.

```powershell
docker run --rm -v "${PWD}\backend\load-tests:/scripts" `
  -e TEST_TYPE=smoke `
  grafana/k6 run /scripts/jobboard.js
```

Replace `smoke` with `load`, `stress`, `spike`, or `soak` to select another
profile. The script defaults to `http://host.docker.internal:3000`; set
`BASE_URL` only to `http://localhost:3000` or `http://127.0.0.1:3000` when
running k6 directly on the host.

| Profile | Pattern | Maximum virtual users | Duration |
|---|---|---:|---:|
| `smoke` | Checks basic endpoint availability at one user | 1 | 10 seconds |
| `load` | Gradually increases ordinary load and then ramps down | 5 | 50 seconds |
| `stress` | Gradually raises load to a bounded peak | 8 | 50 seconds |
| `spike` | Quickly raises the number of users and then lowers it | 8 | 24 seconds |
| `soak` | Holds a small, steady load to observe sustained behavior | 3 | 60 seconds |

The profiles are deliberately short and capped to reduce impact on the local
machine. The `soak` profile is a short endurance check, not a long-duration
production soak test. Thresholds require fewer than 1% failed requests, more
than 99% successful checks, and endpoint response-time percentiles below the
configured limits.
