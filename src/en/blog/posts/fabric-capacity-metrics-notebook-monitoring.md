---
title: "Monitoring Fabric Capacity from a Notebook: Why the Capacity Metrics Model Returns Nothing, and Which Threshold Actually Matters"
date: 2026-12-11
category: "Fabric · Capacity"
excerpt: "Query the Capacity Metrics semantic model with DAX and you may get an empty table with no error. The cause is M parameters. Here is how I catch capacity bottlenecks from a notebook, and which measures and thresholds I use."
trUrl: /tr/blog/fabric-kapasite-metrics-notebook-izleme/
enUrl: /en/blog/fabric-capacity-metrics-notebook-monitoring/
---

At a multi-country client we run several Fabric capacities with a few hundred workspaces on them. Users kept reporting slow reports, and now and then a "capacity limits" error. The only alert we had was an email every 5 minutes whenever utilization went above 90%. Nobody read it, because most of the time nothing was actually wrong.

The goal was simple: know when a capacity is genuinely under pressure, and see who is filling it at that moment. I built this with a notebook that queries the Capacity Metrics semantic model. Two lessons came out of it: the model can quietly hand you an empty result, and "utilization %" is the wrong metric to alert on.

## Symptom

My first attempt was a plain DAX query from a notebook:

```python
import sempy.fabric as fabric

q = """
EVALUATE
SUMMARIZECOLUMNS(
    'TimePoints'[TimePoint],
    "delay_pct", 'All Measures'[Dynamic interactive delay %]
)
"""
df = fabric.evaluate_dax(dataset="<metrics_model>", workspace="<metrics_workspace>", dax_string=q)
```

No error, no warning, zero rows. The same measure was clearly populated in the Metrics report. I added a capacity filter: still empty. I tried the timepoint detail table: empty too.

The second symptom was subtler. When the 90% alert fired, users felt nothing. When users complained, there was sometimes no alert at all.

## Root cause 1: M parameters

Several tables in the Metrics app model are DirectQuery and depend on Power Query (M) parameters. The report fills these from its slicers. When you send DAX from outside, over XMLA or semantic link, and don't set the parameter, the source query runs empty. The model doesn't treat that as an error.

The two parameters I needed:

- `CapacitiesList`: which capacity to read.
- `TimePoint`: a single point in time, for the timepoint detail tables (which item burned how much CU in that 30-second window).

You can set them at the top of the query with `DEFINE MPARAMETER`:

```dax
DEFINE
    MPARAMETER 'CapacitiesList' = {"<capacity_id>"}
EVALUATE
SUMMARIZECOLUMNS(
    'TimePoints'[TimePoint],
    TREATAS({"<capacity_id>"}, 'Capacities'[Capacity Id]),
    "delay_pct",     'All Measures'[Dynamic interactive delay %],
    "rejection_pct", 'All Measures'[Dynamic interactive rejection %],
    "bg_rej_pct",    'All Measures'[Dynamic background rejection %]
)
```

Three things to watch:

1. Parameter names are case-sensitive. Get one wrong and you still get no error, just an empty result.
2. The `Dynamic ...` measures expect exactly one capacity in filter context. With no filter or several capacities they return blank. Loop over capacities one at a time.
3. The timepoint detail table takes a single-value parameter. One timepoint per query; pass several and you get a parameter error.

```dax
DEFINE
    MPARAMETER 'CapacitiesList' = {"<capacity_id>"}
    MPARAMETER 'TimePoint' = (DATE(2026,1,15) + TIME(9,30,0))
EVALUATE
SUMMARIZECOLUMNS(
    'Timepoint Interactive Detail'[Item],
    'Timepoint Interactive Detail'[Workspace Id],
    "tp_cu", SUM('Timepoint Interactive Detail'[Timepoint CU (s)])
)
```

You may not be able to open the model definition to check parameter names. In my case the model is managed by the service, so the TMDL wasn't readable. I confirmed the names by trial queries and by reading Microsoft's open-source monitoring notebooks.

## Root cause 2: the wrong metric

Fabric smooths usage over time. Interactive operations are spread over at least 5 minutes, background operations over 24 hours. A capacity can briefly go above 100% without anyone noticing; what matters is how much future capacity has already been borrowed. The throttling stages are defined on exactly that:

| Future capacity consumed | What happens |
|---|---|
| 🟢 Up to 10 minutes | Overage protection, users don't notice |
| 🟡 10–60 minutes | Interactive delay: new interactive requests wait ~20 s |
| 🔴 60 minutes – 24 hours | Interactive rejection: reports fail with "capacity limits" |
| ⛔ Over 24 hours | Background rejection: refreshes are rejected too |

So a 90% utilization alert tells you neither "users are slow" nor "users are getting errors." The Metrics model has measures for the stages themselves: `Dynamic interactive delay %` and `Dynamic interactive rejection %`. When either reaches 100%, that stage has started.

## Solution

The setup has three parts:

1. **Capacity status, hourly.** A pure Python notebook (not Spark, which matters for cost) reads the last two hours of timepoints per capacity. Two levels:
   - Warning: `Dynamic interactive delay %` > 100. Users feel the slowdown.
   - Critical: `Dynamic interactive rejection %` ≥ 75. Errors are close. At this level an hourly check can be too late; you need a 10–15 minute cadence or Activator.
2. **Who is filling it, by sampling.** Interactive operations are smoothed over at least 5 minutes, so reading one timepoint every 5 minutes catches every operation at least once. That's 12 queries per capacity per hour, a few seconds each. Item share is `Timepoint CU (s) / (SKU CU × 30)`. Example: on an F64 one timepoint is 64 × 30 = 1,920 CU(s). An item burning 192 CU(s) in that timepoint is holding 10% of the capacity on its own.
3. **Results to a table, emails under control.** Findings go to a Lakehouse table. The same finding triggers at most one email per day. For the first weeks the emails only go to me; item owners will be added once the thresholds settle.

Example item thresholds: interactive, an item above 5% of capacity in a single timepoint notifies its owner, above 10% goes to the platform team. Background: 2% per day. Calibrate these against a week of your own data. Using percentages instead of an absolute CU/s value lets the same rule work across SKUs.

Two more traps:

- The Timepoints table carries values for future timepoints too (the smoothing projection). I end my window at "now minus 20 minutes."
- The monitoring notebook burns CU itself. We had already seen a Spark-based check running every 15 minutes eat a noticeable amount of capacity over two weeks. That's why I went with pure Python, and measured the notebook's own consumption in Metrics after the first week.

This is detection. On the prevention side, look at capacity-level and workspace-level surge protection: they limit how much a single workspace can borrow against the whole capacity in the first place.

## How to verify

- Empty result? Check the `MPARAMETER` lines and the spelling of the names first. Then make sure exactly one capacity is in the filter.
- Put the notebook's numbers for one timepoint next to the Metrics report's timepoint page. They should match exactly.
- The measures come back as fractions (0.75). Multiply by 100 before comparing to thresholds.
- Replay an hour when users complained. In my first test the highest peak was a single failed query holding about 15% of the capacity for several minutes. A high item share often comes from one bad query, not from a badly built report.

## Checklist

- The DAX query starts with the `CapacitiesList` parameter
- Timepoint detail queries pass a single-value `TimePoint` parameter
- Capacities are queried one at a time in a loop
- Alerts are tied to the delay and rejection measures, not utilization
- The query window excludes future timepoints
- The monitoring notebook is pure Python and its own CU usage is measured
- Emails were tested in a dry run first, and repeat findings are suppressed

## Sources

- [Understand the Microsoft Fabric capacity throttling](https://learn.microsoft.com/fabric/enterprise/throttling)
- [What is the Microsoft Fabric Capacity Metrics app?](https://learn.microsoft.com/fabric/enterprise/metrics-app)
- [Fabric Capacity Metrics app: Timepoint page](https://learn.microsoft.com/fabric/enterprise/metrics-app-timepoint-page)
- [Semantic link: sempy.fabric.evaluate_dax](https://learn.microsoft.com/python/api/semantic-link-sempy/sempy.fabric#sempy-fabric-evaluate-dax)
- [Surge protection](https://learn.microsoft.com/fabric/enterprise/surge-protection)
