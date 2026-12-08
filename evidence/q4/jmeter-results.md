# Q4 Performance Testing – JMeter (Danielius)

**Tool:** Apache JMeter 5.6.3
**Build tested:** main @ commit ______
**Environment:** Windows laptop, app running locally (`npm start`, http://localhost:3000); JMeter running on the same machine
**Date:** 08/12/2026

## Test plan
| Element | Configuration |
|---|---|
| Thread Group "Academic users" | Virtual academic users (threads, ramp-up and loops varied per run) |
| HTTP Request Defaults | http, localhost, port 3000 |
| HTTP Cookie Manager | Keeps each virtual user's login session |
| HTTP Header Manager | Content-Type: application/json |
| Samplers | POST /api/login → GET /api/equipment → GET /api/bookings |
| Response Assertion | Response code equals 200 |
| Duration Assertion | Response time under 500 ms |
| Listeners | View Results Tree, Summary Report, Aggregate Report |

Booking creation was deliberately excluded: many virtual users booking the same slot would return 409 conflicts, which are correct behaviour, not performance errors.

Before every run, results were cleared and the test data was reset (`POST /api/test/reset`) so each run was measured independently. A 1-user smoke run confirmed all three requests returned 200 before load was applied.

## Results
| Test | Users | Ramp-up | Loops | Samples | Avg (ms) | 95% line (ms) | Max (ms) | Error % | Throughput (req/s) |
|---|---|---|---|---|---|---|---|---|---|
| Load | 50 | 10 s | 5 | 750 | 2 | 4 | 11 | 0.00% | 76.2 |
| Stress 1 | 200 | 10 s | 5 | 3,000 | 2 | 4 | 25 | 0.00% | 300.5 |
| Stress 2 | 500 | 10 s | 5 | 7,500 | 37 | 54 | 103 | 0.00% | 734.4 |
| Stress 3 | 1000 | 5 s | 5 | 15,000 | 522 | 1,276 | 4,430 | 74.32% | 1,057.6 |

## Analysis
- **Expected load (50 users):** all requests succeeded, with an average response time of 2 ms and a 95th percentile of 4 ms. The system meets the 500 ms target comfortably.
- **200 users:** no measurable change from the load test.
- **500 users:** response times start to rise (average 2 ms → 37 ms, 95th percentile 54 ms) but every request still succeeds within the target. This is the first sign of the system working harder.
- **1000 users:** performance degrades sharply. The average rises to 522 ms, the 95th percentile to 1.3 s and the maximum to 4.4 s, and 74% of requests fail the 500 ms duration assertion.

## Error investigation
The failed samples at 1000 users were inspected in View Results Tree (Errors only). Sampled failures for both POST login and GET bookings returned **HTTP 200 OK** with load times of 557–595 ms. The requests succeeded functionally; they were recorded as errors only because they exceeded the 500 ms Duration Assertion.

**Conclusion:** under stress, the system **degrades gracefully** (correct but slow responses) rather than crashing or returning server errors. Its capacity limit against the 500 ms response-time requirement lies **between 500 and 1000 concurrent users**.

## Limitations
- JMeter and the application ran on the same laptop and competed for CPU and memory, so the measured limit is likely lower than on dedicated hardware.
- The 500 ms target is a team-chosen threshold for an interactive web form, not a stated requirement; a different threshold would change the error percentage.
- The application reads its JSON data file on every request. This is a probable bottleneck at high concurrency; a database would be expected to scale better.
- Only read-heavy traffic was tested; concurrent booking creation (writes) was not load-tested.
- Results vary slightly between runs, so the numbers are indicative, not exact.

## Evidence
| File | Contents |
|---|---|
| `lab-equipment-load-test.jmx` | Load test plan (50 users) |
| `Lab Equipment - Stress Test.jmx` | Stress test plan (200 / 500 / 1000 users) |
| `jmeter_smoke_test.png` | 1-user check, all requests passing |
| `jmeter_load_summary.png`, `jmeter_load_aggregate.png` | Load test results |
| `jmeter_stress_200.png`, `jmeter_stress_500.png`, `jmeter_stress_1000.png` | Stress test results |
| `jmeter_thread_group_stress_1000.png` | 1000-user Thread Group configuration |
| `jmeter_login_failure.png`, `jmeter_get_failure.png` | Example failed samples (200 OK, over 500 ms) |