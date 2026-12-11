---
title: "A Power BI Optimization Guide for Shared Fabric Capacity"
date: 2026-12-11
category: "Fabric · Capacity"
excerpt: "When the capacity turns red, where do you look first? A step-by-step optimization flow, from reading consumption in Capacity Metrics to semantic models, data loading and report design."
trUrl: /tr/blog/power-bi-optimizasyon-rehberi/
enUrl: /en/blog/power-bi-optimization-guide/
---

When many teams share the same Fabric (or Premium) capacity, one heavy semantic model can slow down everyone's reports. The situation I run into most as a capacity admin is this: nobody is doing anything wrong on purpose, but nobody knows how much load their own model puts on the capacity either.

This post is a generalized version of an internal guide I wrote for report and model owners. The goal is simple: answer "is my model the problem?" with numbers, and if it is, start with the steps that give the most back for the least effort.

## A quick capacity primer

Every operation in Fabric consumes Capacity Units (CU), reported as **CU(s)**, or CU-seconds. There are two kinds of operations:

- **Background:** scheduled work such as dataset refreshes, dataflows and pipelines. Fabric **smooths these over 24 hours**.
- **Interactive:** users opening reports, changing filters, running DAX queries. These are smoothed over at least 5 minutes, and up to 64 minutes depending on how much they consume.

Capacity is evaluated in 30-second **timepoints**. An F64 capacity provides 64 CU every second, so:

| Measure | For F64 |
|---|---|
| One timepoint (30 s) | 1,920 CU(s) |
| One day | 5,529,600 CU(s) |
| 14 days | ~77.4 million CU(s) |

These numbers matter because "this model uses 3 million CU(s)" means nothing on its own. It only means something once you know what share of the capacity it is.

## When should you optimize?

Every environment is different, but an approach that works is to compare each item's **background consumption over the last 14 days** with the capacity's 14-day total. The bands below are the example thresholds I use. Adjust them to your capacity size and number of items.

| Status | Share of 14-day capacity | Roughly on F64 | What to do |
|---|---|---|---|
| 🟢 Green | < 1% | < 0.8M CU(s) | Nothing needed |
| 🟡 Yellow | 1% – 2.5% | 0.8 – 1.9M | Look at the quick wins |
| 🔴 Red | 2.5% – 5% | 1.9 – 3.9M | Review the model and data load |
| ⛔ Critical | > 5% | > 3.9M | Treat it as a priority |

On the interactive side, a single timepoint is the better lens: if **one report regularly uses more than about 10% of a timepoint** on its own (~200 CU(s) on F64), something is off in the report design or the DAX.

## Step 1: Read the consumption

Everything starts with the **Microsoft Fabric Capacity Metrics** app.

1. Open the **Compute** page and go to the **Items (14 days)** table at the bottom.
2. Filter to your own workspace.
3. Sort items by CU(s) and read **background** and **interactive** consumption separately.

High background usually points to refreshes and the model. High interactive usually points to report design or measures. That split tells you which steps to focus on.

## Step 2: Quick wins

These usually take an afternoon and pay back surprisingly well:

- **Delete test copies.** Forgotten copies like "Report_v2_final_test" keep refreshing too.
- **Question the refresh schedule.** If the source updates once a day, refreshing the model every hour buys nothing.
- **Avoid manual refreshes during the day.** Large refreshes triggered in business hours compete with interactive usage and slow everyone down.
- **Switch off unused models.** A model behind a report nobody has opened in 90 days doesn't need to refresh.

## Step 3: The semantic model

Most background consumption comes from the model itself.

- Use **Measure Killer** to find and remove unused columns and measures.
- Use **VertiPaq Analyzer in DAX Studio** to see how much space each column takes. Usually a handful of columns are the problem.
- Watch out for **high-cardinality columns**: GUIDs, transaction IDs, timestamps down to the second. If the report doesn't really use them, drop them. If it does, splitting date and time is often enough.
- **Load only the years you need.** If the report shows the last 3 years, don't pull 10 years of history into the model.
- **Merge models that carry the same data.** If 3 or 4 models load the same tables separately for different teams, one shared model eases both the capacity and maintenance.
- **Tabular Editor's Best Practice Analyzer** is a good starting point for a quick overall check.

## Step 4: Data loading

- **Push transformation logic to the source.** Moving heavy joins and groupings from Power Query into a view in your data warehouse takes the work off the capacity.
- **Remove copy-only dataflows.** A dataflow that takes data from one place and drops it somewhere else without transforming it is just an extra refresh layer.
- **Point SharePoint connections at the file, not the folder.** Connections that list folders from the site root scan the whole site on every refresh.
- **Use incremental refresh.** Refreshing only the last few days is far cheaper than reloading the full history every day.
- **Avoid DirectQuery chains on top of models.** Composite models that connect to another semantic model via DirectQuery query two models on every interaction. Switch to import where you can.

## Step 5: Report design

If interactive consumption is high, focus here.

- Measure each visual with **Performance Analyzer**. Usually one or two visuals take most of the time.
- **Reduce the number of visuals per page.** Each visual is a separate query. One table, or splitting into a few pages, often beats a page of 20 cards.
- **Simplify the DAX.** Row-by-row iterators, nested CALCULATEs and FILTER(ALL(...)) patterns are frequent culprits.
- **Keep RLS simple.** Complex RLS expressions are added to every query. Where possible, turn the permission mapping into a table at the source and apply it with a simple filter. My [dynamic RLS post](/en/blog/powerbi-dynamic-rls-userprincipalname/) covers one way to do that.
- **Check automations that query the report.** Subscriptions, exports and scripts that open the report periodically also count as interactive consumption.

## Step 6: Measure the result

After making changes, wait for the 14-day window and look at the same item again in Capacity Metrics. Optimization without measurement is just a guess.

## Common symptoms

| Symptom | Likely cause | Step |
|---|---|---|
| Refresh takes very long | Unneeded columns, too much history | 3, 4 |
| High background CU(s) but low report usage | Frequent refresh, unused model | 2 |
| Report opens slowly | Too many visuals, heavy DAX | 5 |
| Interactive usage peaks in business hours | Daytime manual refreshes, complex RLS | 2, 5 |
| Same data in several models | No shared model | 3 |

## A typical example

A regional sales report was using about 4% of the capacity over 14 days, which put it in the red band. Looking closer showed two things:

1. The model refreshed 8 times a day, but the source data changed once a day. Cutting refresh to once a day brought background consumption down sharply.
2. RLS was applied through a complex DAX expression that walked several tables in the model. The permission mapping was moved to the source view, leaving only a simple user filter in the model. Interactive consumption and report load time dropped noticeably.

No new tool was needed and the report itself didn't change. Looking in the right place was enough.

## Checklist

- I checked my items' 14-day consumption in Capacity Metrics
- I looked at background and interactive consumption separately
- I cleaned up test copies and unused models
- I matched refresh frequency to how often the source updates
- I removed unused columns and measures
- I reviewed high-cardinality columns
- I set up incremental refresh where it makes sense
- I found the slowest visuals with Performance Analyzer
- I measured the result again 14 days after the changes

## Resources

- [Fabric throttling and smoothing](https://learn.microsoft.com/fabric/enterprise/throttling)
- [Microsoft Fabric Capacity Metrics app](https://learn.microsoft.com/fabric/enterprise/metrics-app)
- [Capacity Metrics: Compute page](https://learn.microsoft.com/fabric/enterprise/metrics-app-compute-page)
- [Optimize your capacity](https://learn.microsoft.com/fabric/enterprise/optimize-capacity)
- [Incremental refresh overview](https://learn.microsoft.com/power-bi/connect-data/incremental-refresh-overview)
- [Performance Analyzer](https://learn.microsoft.com/power-bi/create-reports/performance-analyzer)
