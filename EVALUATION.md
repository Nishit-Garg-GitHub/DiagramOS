# Evaluation protocol
No accuracy, cost, runtime or benchmark quality results are claimed by this starter. All target thresholds below are proposed goals, not measurements.

## Dataset
Use 12–30 authorized diagram images: 4+ flowcharts, 4+ labelled scientific schematics, 4+ mathematical/graph-related images. Include low-resolution, colored, long-label, dense-label, Hindi and Arabic stress cases; one deliberately complex illustration for failure analysis. Separate development and held-out evaluation before adjusting prompts. Do not use precomputed outputs as model predictions. Built-in synthetic sample is a development case only, with ground truth in docs/SAMPLE_GROUND_TRUTH.md.

For each image, annotate source dimensions, each visible label transcription/bbox, protected spans, shape type/geometry, directed connectors and endpoints or semantic source/target; record uncertainty. A bilingual reviewer labels target translation quality. Save CSV/JSON locally with provenance and licensing. Keep ground truth separate from model calls.

## Metrics
| Metric | Definition | Proposed initial target for clean held-out schematics |
|---|---|---|
| Pipeline success | valid response + rendered scene / all inputs, failures count | ≥ 85% |
| Text detection precision/recall/F1 | one-to-one bbox association (IoU ≥ .5) then counts TP/FP/FN | ≥ .80 F1 |
| CER | sum Levenshtein edits / total annotated characters, matched labels; also report missed labels | ≤ .15 |
| Notation preservation | exact protected span matches / all annotated protected spans, including omitted ones | ≥ .95 |
| Shape fidelity | one-to-one same-kind match IoU ≥ .5; report F1 and mean IoU among matches | ≥ .75 F1 |
| Connector fidelity | exact directed endpoint associations / ground-truth edges, precision and recall | ≥ .75 F1 |
| Translation | bilingual rubric semantic accuracy 0,1,2; terminology 0,1,2; report reviewer count | mean ≥ 1.5 per dimension |
| Layout | text overlap pair count, clipped labels, normalized displacement from aligned source anchors | median overlaps down vs baseline, no added clipping |
| Editability | independent vector nodes and editable text labels / expected | ≥ 90% |
| Latency and tokens | end-to-end wall-clock p50/p95, usageMetadata input/output if available | report measured, no fabricated price |
| Cost | actual billed cost or explicitly estimated tokens × dated published provider pricing | report method, no guessed pricing |

BBox IoU = intersection / union area; handle zero-area lines with endpoint distance or tolerance envelope and report threshold. Pair labels/shape via maximum bipartite matching, not index; define normalization and thresholds before evaluation. Do not treat non-text shapes as text boxes. Render to inspect line endpoints and font shaping. Browser getBBox is layout evidence only; output counts are not source recall. Laplacian variance is informational, not accuracy.

## Run protocol
Baseline (v0.1) vs hybrid pipeline: same held-out input, languages, model/version, prompt version, no human edits before automated metrics. Repeat two runs on subset to expose nondeterminism. Record failures with reason; compute success over all and conditional metrics with denominator, include missed labels in recall. Use identical source and resolution. Save generated SVG/JSON, screenshot and human correction time for review. Review translations independently against source. Include uncertainty, sample size and adverse cases.

## Acceptance checks
- T1 malformed image/oversize/unsupported extension reject; no secret leakage.
- T2 missing key/invalid model/quota or network error returns explicit failure; no scene.
- T3 actual fresh upload produces non-empty scene, valid schema and SVG node types.
- T4 source label retained; protected formula unchanged; no unsupported label invented (manual).
- T5 edit text/position, export SVG/JSON and reopen; verify edit persisted, no raster hidden in SVG.
- T6 overlap/clipping checks update after edit; verify intentional collisions detected.
- T7 resize viewport/zoom; native vector remains sharp and original comparison remains usable.
- T8 target language long labels and Arabic visual reading order checked by human; report unsupported cases.
- T9 future auto-layout improves collision objective while protecting associations.
- T10 future translation-only call does not modify shape geometry or IDs.
- T11 export malicious text renders as literal; reject malicious fill or raw markup.
- T12 collect real results on unseen dataset; failure examples must be included.

## Run log columns
run_id,image_id,split,language,model,prompt_version,status,error,latency_ms,input_tokens,output_tokens,truth_labels,pred_labels,tp,fp,fn,cer,protected_total,protected_exact,shape_tp,shape_fp,shape_fn,edge_tp,edge_fp,edge_fn,overlaps,clipped,translation_semantics,translation_terms,reviewer,notes
