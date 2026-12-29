# Age-32 V2 handoff — 29 December 2026

Scope: `sapiens-v2` only. No source photographs copied to GitHub or any 3D generation service. No runtime anatomy changes during the final pass. The reference set contains broad and mild smiles plus an oblique open-mouth view, not a calibrated neutral multi-view capture. The small profile image is not a strong independent constraint.

## Retained mesh

Verified regression CI: [52484140425](https://github.com/MattGid/sapiens/actions/runs/52484140425). Exact rendered mesh: 329,984 triangles, zero flips relative to the reference mesh; minimum retained relative triangle area 0.4016. The current horizontal silhouette MAE is 3.4344 rig units versus 5.2844 pre-fit; per-view current errors are 4.349, 4.232, 3.012, 1.890. This is neither a physical measurement nor a percentage identity score. All four held-out jaw-strength selections retained existing strengths. The 64 independent perturbation trials still saturated controls 2, 3 and 8.

## Expression fit: do not ship the smile-lid correction

The 30 split/amplitude combinations were evaluated on two independent deterministic controller clips: 600 controlled candidate-pose evaluations plus 60 idle evaluations. Only three variants were safe in all 20 controlled frames per variant, with median aperture reductions of only 0.042–0.043 rig units. None preserved both idle poses. No runtime routing is allowed. New per-contact-sample penetration check prevents a net-count cancellation from hiding new intersections.

## Camera fitting: optical sensitivity and held-out nasal marks

Run the tested diagnostic `python tools/portrait32/glasses_sensitivity.py` from the repository root or its directory. In 27 hypothetical optical stress cases, apparent IPD shifts in glasses views and local magnification changed the nasal-tip depth and height by at most about 0.36 rig units from the nominal calibrated solution; chin height varied by about -1.07/+1.21 and the inner-canthus lateral mark by -0.97/+0.89.

Run `OPENBLAS_NUM_THREADS=1 python tools/portrait32-leave-view-out.py` from the repository root. Eight actual three-view fits (four with all landmarks, four without oral/chin targets) and one full fit were run locally. In each case the excluded camera was independently fitted from eye and ear anchors, not nasal or oral targets. Mean nasal reprojection error (rig units):

| Excluded view | Generic prior | Three-view fit | Three-view fit excluding oral/chin targets |
|---|---:|---:|---:|
| 0 | 2.439 | 1.728 | 1.765 |
| 1 | 4.332 | 3.076 | 3.107 |
| 2 | 4.103 | 3.525 | 3.499 |
| 3 | 3.331 | 2.760 | 2.724 |

All four withheld views favor the calibrated nasal landmarks over the generic prior, even when training ignores oral and chin marks. The fitted nose-tip vertical correction remains negative in every fold (about -2.76 to -4.15 without oral/chin targets), but depth is especially dependent on the oblique view (-2.83 when excluded, about -0.30 to -0.52 otherwise). The oblique held-out oral error worsens from 6.357 to 7.216 in the unrestricted fit, illustrating expression mismatch and the limits of a single neutral oral geometry. These are landmark fits rather than exact rendered-surface or pose-matched image errors. Do not apply their residuals directly to the live mesh. Retain the current conservative anatomy and avoid further depth or mouth-width changes based on this evidence alone.

## GPU and browser

The connected browser and direct Cloudflare inspection were unavailable. The two isolated Chromium SwiftShader diagnostics ([first](https://github.com/MattGid/sapiens/actions/runs/52484737676), [retry](https://github.com/MattGid/sapiens/actions/runs/52485537173)) both built the branch, but both stopped at the same GPUPipelineError: A valid external Instance reference no longer exists. The retry disabled the software GPU watchdog and removed the extra main-thread adapter request, without changing runtime code. The failure occurred before age/physics readiness, so no posed WebGPU verification or hardware-performance conclusion is warranted. It is not established whether the issue is specific to the fallback environment. The older preview reported as visually verified is https://0bdcdece.sapiens-et3.pages.dev/?lang=en ; it was not revalidated in this pass.

The full local workspace and continuous bootstrap checkpoints were absent, and direct GitHub access from the local shell failed DNS resolution. Finite CI fitting and local landmark-only stress tests were completed instead. Continuous execution cannot be certified. Next step: actual hardware WebGPU with matched mild and broad smiles, fixed camera and pupil-relative aperture/commissure/teeth measurements, and independent deformation checks. No further static facial edits until that evidence is available.
