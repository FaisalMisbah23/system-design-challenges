# Part 3: two choices

| picker | rate/s | p50 ms | p99 ms | share sent to slow C |
|---|---:|---:|---:|---:|
| round robin | 60 | 22.2 | 317.4 | 33% |
| round robin | 90 | 28.2 | 459.4 | 33% |
| round robin | 120 | 28.2 | 3221.4 | 33% |
| round robin | 150 | 35.9 | 3296.9 | 33% |
| least connections | 60 | 14.9 | 116.6 | 9% |
| least connections | 90 | 16.3 | 148.2 | 14% |
| least connections | 120 | 33.0 | 310.4 | 14% |
| least connections | 150 | 51.6 | 356.6 | 17% |
| two choices | 60 | 18.0 | 120.9 | 27% |
| two choices | 90 | 20.6 | 186.0 | 25% |
| two choices | 120 | 19.8 | 161.6 | 21% |
| two choices | 150 | 194.2 | 928.7 | 18% |

Across the four tested rates, round robin sent about 33% of completed requests to slow C, least connections about 14%, and two choices about 23%. For a fleet of 200 servers behind several balancers, I would choose two choices because each balancer can compare two local candidates without needing a globally synchronized connection count.

![p99 by picker](chart.svg)
