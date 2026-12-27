---
title: Build Metrics
publishDate: 2026-11-22 00:00:00
organisation: SafetyCulture
description: |
  I created an analytics platform to measure our web platform's internal adoption and tooling productivity.
---

### Overview
Observability is a cornerstone of a successful CI system.

By understanding how builds are performing and whether bottlenecks exist across CI jobs, a team can resolve issues that contribute to many lost hours each week.

I built an observability system within GitHub Actions as a bespoke solution to assess build performance and ensure meaningful alerting for issues across the stack.

S3 was leveraged to store meaningful build data across jobs in JSON format, and this data was retrieved during CI and aggregated by Grafana using connectors.

### Reliability, Speed & Capacity
![Grafana dashboard showing failure rate by workflow, mean time to repair, workflow and job duration, runner queue time, and compute minute consumption](/assets/projects/charts-1.png)

*Reliability and capacity metrics: failure rate, mean time to repair, workflow duration, runner queue latency, and compute minute consumption.*

### Adoption, Jobs & Artifacts
![Grafana dashboard showing job outcomes by step, runner distribution, adoption metrics for CI runs and merges, and MFE bundle size over time](/assets/projects/charts-2.png)

*Adoption and artifact metrics: job outcomes, CI run volume, merges to main, active branches, and micro-frontend bundle size over time.*


### Conclusive results

These changes let us spot spikes in build times and critical workflows such as test jobs before they became bottlenecks. Addressing them early saved hundreds of engineering hours over the year, helping engineers move faster than ever in the agentic era.