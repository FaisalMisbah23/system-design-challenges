# Part 1: round robin over one and three backends

Machine: Windows 10 Pro desktop, Intel Core i5-2500 (4 cores); test traffic used local loopback

Node.js: v26.13.1

Backends: 10 ms average work each (random, exponential)

| backends | rate/s | p50 ms | p99 ms | served per backend |
|---:|---:|---:|---:|---|
| 1 | 30 | 10.1 | 68.4 | A 213 |
| 1 | 60 | 15.9 | 77.0 | A 449 |
| 1 | 90 | 165.4 | 354.7 | A 680 |
| 1 | 120 | 537.8 | 2480.6 | A 920 |
| 1 | 150 | 1953.9 | 5687.3 | A 1161 |
| 3 | 30 | 10.9 | 75.0 | A 71, B 71, C 71 |
| 3 | 60 | 8.6 | 53.3 | A 150, B 150, C 149 |
| 3 | 90 | 13.2 | 91.2 | A 227, B 226, C 227 |
| 3 | 120 | 13.0 | 72.7 | A 306, B 307, C 307 |
| 3 | 150 | 19.9 | 185.3 | A 390, B 390, C 389 |

One backend's p99 turned sharply upward at **90 requests/second**, rising from 77.0 ms at 60 requests/second to 354.7 ms. At 90 requests/second, three backends had a p99 of **91.2 ms**.

Round robin split requests evenly across three backends: for every rate, the largest and smallest served counts differed by at most one. For example, at 150 requests/second they served 390, 390, and 389 requests.

![p99 with one and three backends](chart.svg)
