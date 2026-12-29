# Age 32 surface fit

Run in this directory using Node 24 and Python with NumPy and SciPy.

    export OPENBLAS_NUM_THREADS=1
    node --experimental-transform-types engine.mjs
    python solve32.py
    python shape.py
    node verify.mjs
    python assess.py

The first command extracts the neutral head at the engine age corresponding to display age 32 and applies fit32. Camera estimation uses manually marked corresponding points in four views, a perspective camera per view and a symmetric face prior. The last row of shape.py output is the proposed control table for src/sapiens/shape32.ts. Rows contain centre XYZ, radius XYZ, axis and signed amplitude in rig units. Copy that table after reviewing constraints. Rerun verify and assess to check the actual TypeScript code.

Outline observations are horizontal intersections in image coordinates, with zero denoting occlusion. The first three sets drive the surface solve. The fourth set of contour rows checks generalisation, though that photo also contributes landmarks to camera fitting. The reported metric measures horizontal border error divided by fitted camera scale. It is sensitive to expression, beard, view angle and assumed eye separation. It cannot measure identity or true anatomical accuracy.

The 25 local displacement functions leave eye contact surfaces protected. Retain mesh connectivity and inspect frontal and oblique renders during a blink, a smile and a cheek drag before accepting updates. The earlier aggressive jaw settings reduced geometric error but pinched the animated chin.

## Sensitivity analysis

After the steps above, set FIT_UNTIL to an absolute ISO 8601 timestamp with timezone and run `python ensemble.py`. Each trial resamples the hand-marked points, lens priors and borders in the first three silhouette sets, then refits all four camera poses and the surface. All trials use the same nominal initialization. FIT_OUTPUT defaults to ensemble. Use a fresh output directory after changing the data or model. Resume only with identical inputs. Keep trial data local.

summary.txt reports the 5th, 50th and 95th percentiles in controls order. These are simulated sensitivities to assumed annotation noise. A narrow spread near a parameter bound can mean saturation. Check the held-out borders and the moving portrait before accepting any geometry change.

## Eye-contact regression

Run `node --experimental-strip-types eye_contact_test.mjs` for the analytic contact test. Regenerate the local mesh with engine.mjs after updating the branch; verify.mjs then applies the same contact constraint as the live age field and reports the number of adjusted eyelid vertices and the maximum correction. It compares to the original age-32 clearance (capped at 0.3 mm), so pre-existing intersections are not mistaken for new ones. This is a neutral-surface test, not a substitute for checking animated blink and gaze in WebGPU.

## Posed smile targets (not neutral mesh targets)

`python smile_metrics.py` independently measures the aperture, corners and projected width of the central incisor pair from three front views, removing roll and image scale using the pupil axis. Broad smile targets: width 62.9–69.0 rig mm, central lip aperture 12.9–13.3, corner elevation relative to aperture midpoint 6.3–6.8, central incisor pair width 18.5–18.7. The re-marked milder smile has projected width 61.27, aperture 8.76 and corner lift 2.85. The projected incisor pair is not its 3D anatomical width; the current nominal 8.9 mm central incisors are already plausible. Do not widen or narrow the teeth from these projections alone. The different expressions should constrain separate animation states rather than be averaged into the neutral lip surface. For a comparable render, mark the same eight screen-space points and use measurements(row). Compare like-for-like expressions and avoid measuring a moving face during acquisition. Values depend on perspective, lip occlusion and assumed pupil distance.

## Sagittal continuity and exact render topology

`node --experimental-strip-types midline_test.mjs` checks the composed displacement field: sagittal derivative continuity, orbital edge continuity and sampled local Jacobian determinants. Smoothing preserves the previous amplitudes and is confined to the midline and the narrow orbital edge transitions. It is not a substitute for animated or dense mesh checks.

`engine.mjs` now also writes the exact render triangulation (UV-expanded indices mapped to the original vertex order) and reconstructs the age-32 runtime age field independently of the offline verifier. `assess.py` compares the two paths at every rendered vertex and checks actual triangle normals. Regenerate inputs before running it. No original photos are needed for these checks. Keep generated mesh data and reports local.

## Expression-selection sensitivity

Run `OPENBLAS_NUM_THREADS=1 python pose_sensitivity.py --trials 32`. This finite diagnostic needs the existing landmark annotations only. Paired camera fits compare all landmarks with a selection excluding chin, lip and labial marks and downweighting smile-dependent nasal marks. The output remains local and cannot automatically modify the anatomy. Do not interpret excluded landmark intervals (which collapse to their priors) as certainty. In the first 32 paired fits, tip lowering remained supported, while nostril and alar depth corrections weakened when the broad-smile evidence was reduced. This is a reason to avoid more aggressive nose-depth changes until an independent rendered profile is available.

## Independent nasal projection audit

After regenerating the mesh, run `python nose_audit.py`. The camera is fitted only to the actual model's eye corners and approximate ear landmarks, not the nose or the smile. It reports projection residuals for the nasal tip, alae and subnasale, evaluates a bounded local six-control candidate on held-out photo views, and checks triangle orientation. It never writes a runtime shape or uploads reference photos. The ear correspondences and expression differences limit precision; a candidate is advisory until checked in motion.

## Local mesh compression

Run `python mesh_stress.py` after engine and verify. Zero flipped triangles does not imply good deformation. This audit reports severe area compression and normal changes, with anatomical part labels and original-relative area. It distinguishes tiny triangles from meaningful mesh distortion. Use it to target any correction to the actual affected surface.

## Orbital contact-zone preservation

The local compression audit identified three near-collapsed eyelid triangles, including two at the upper central corneal contact patch. `protectOrbit32` attenuates the composed portrait field in the native contact patch before the existing radial clearance projection; the attenuation is smooth and fades away toward the orbital rim. The regression now rejects any rendered triangle below 25% of its prior V2 area (excluding degenerate source triangles). Verify the neutral result in CI, then review eyelid movement in the live renderer before tuning it further.

## Motion-channel and oral geometry regression

`node --experimental-transform-types motion32.mjs` exercises the actual age-32 animation controller for three deterministic seeds, including gaze changes, blinks, cheek/nose interaction and jaw/muscle motion. It checks finite state, controller limits and observed motion. This does not test the rendered GPU deformation. `python mouth_audit.py` compares neutral mouth corners and paired inner/outer lip curves against the original blend; it is diagnostic, not a constraint on smiled aperture.

The optional `FIT_MAX_TRIALS` limits the bootstrap sample count. A finite CI sensitivity check uses the existing derived annotations only and deletes trial files without uploading artifacts. It does not replace the requested local overnight solver or provide evidence of true anatomical accuracy.

## Neutral commissure separation from posed smile

The exact age-32 mesh audit before this change found a neutral commissure span of 56.809 rig mm (original blend 54.799) and a mean corner height of -51.001 (original -55.160). The re-marked mild reference is 61.27 rig mm wide in projection; this is a posed measurement and cannot constrain the neutral mouth directly. Because neither a true neutral photograph nor comparable rendered smile is available, halve only the static smile-region x/y residual in fit32, rather than using the broad-smile residual as permanent anatomy. Lip depth, philtrum, jaw, orbital constraint and animation channels remain unchanged. This is a conservative prior, not an exact neutral measurement; retain it only if geometry, contact and silhouette checks remain sound, and compare animated mild and broad poses later.

## Native-resolution reference recheck and jaw saturation

The unglassed mild-smile reference was inspected at native resolution. The pupil centres are approximately (477,297) and (579,296), rather than (473,296) and (585,294). The updated mild-smile numbers above use this correction. The 102-pixel baseline is still an approximate image annotation, not measured anatomy. Do not equate a mild smile with the neutral mouth or change the static fit solely from this measurement. The smallest full-resolution reference is not used as an independent high-precision constraint. `jaw_sensitivity.py` checks whether relaxing three saturated jaw controls improves each observed view. It evaluates the exact age-field mesh as the baseline and only a local approximate candidate displacement; it does not write runtime geometry. A candidate needs stable multi-view improvement, no inverted or heavily compressed triangles, and animated validation before adoption.


Results (29 Dec 2026, branch commit df879617): the 64-trial check still found controls 2, 3 and 8 saturated; all 27 tested jaw-strength combinations passed the local topology guard, but each of four held-out-view selections and the full-view selection preferred the unmodified strengths. Keep current jaw geometry. The exact-render triangulation retained zero inversions and a minimum relative triangle area of 0.402. Silhouette error remains 3.434 rig units against the pre-shape 5.284 baseline. CI run 52435642553 passed; live GPU animation and the local continuous solver remain unverified. Next evidence needed is actual rendered mild/broad smile geometry and eyelid contact in motion, not more jaw narrowing based on saturated controls.

## CPU eyelid deformation audit

`node --experimental-transform-types lid_deform32.mjs` uses the exact exported age-32 surface, rebuilds age-specific eyelid records and runs the engine CPU lid deformation across 48 gaze/blink/squint poses on both original and fitted geometry. It reports central wet-edge clearance against the rotated and retracted optical surface and nearest opposite lid separation at full closure. This is an advisory paired measurement, not a WebGPU validation or a physical anatomy measurement. No source photos or generated mesh are uploaded.

Audit result (29 Dec 2026, commit 5e90a8e, CI 52443319744): 48 poses and 16,512 wet-edge samples including the original comparator; no additional central wet-edge penetrations below -0.25 rig mm. Full-closure nearest-edge p95 separation remained approximately 0.289–0.308 rig mm on the fitted surface. This does not assert mathematically perfect closure or GPU equivalence. Keep the orbital contact protection and avoid blind additional reshaping. The finite 64-trial sensitivity rerun still found saturated jaw controls 2, 3 and 8. Native-resolution unglassed mild-smile reference: at pupil x positions approximately 477 and 579, upper/lower anterior lid boundaries were marked near y 291/303.5 and 290.5/303.5 respectively. With the 102-pixel assumed rig IPD baseline this gives projected apertures of about 7.82 and 8.13 rig mm (at least ±1.25 uncertainty; mild smile, not neutral). Use as an advisory reference only, not a physical anatomical measurement. The added CPU aperture report uses the centre of the eyeball in a straight-on projection, so compare qualitatively until the actual camera and posed smile are matched. The paired test now rejects any increased count of central wet-edge penetration below -0.25 rig mm and any full-closure p95 regression over 0.1 rig mm.


## Live controller eyelid coupling audit

The previous CI run 52443630219 passed the paired CPU eyelid regression. Its frontal synthetic squint=0.5 apertures were 8.11 (L) and 8.61 (R), close to the approximate mild-smile photo apertures, whereas the unsquinted apertures were 10.27 and 10.84. This points to expression matching before any further resting lid or orbital geometry correction. The new audit samples actual deterministic Canli motion frames, stratified by smile intensity, gaze and closure; converts each sample through halBakis, as the live renderer does; then exercises the same paired CPU geometry. Report live results separately from the established 48-pose guard, without interpreting muscle activation or aperture as a matched reference expression. The near-frontal aperture medians are diagnostic, not a target for neutral shape. No source photos are copied to the repository. GPU soft-tissue coupling still requires live validation.


## Reproducible independent bootstrap batches

Earlier finite CI runs all began at seed zero, so the same 64 perturbations should not be counted as additional independent evidence. CI now sets FIT_SEED_OFFSET from the run ID; each new run draws a non-overlapping deterministic seed range, and a rerun repeats its own batch. The ensemble checkpoint records an input digest and seed offset; mismatched or legacy checkpoints must be placed in a fresh output directory rather than silently pooling incompatible results. These are still simulated sensitivity trials, not newly observed photographs. The local command defaults to offset zero and must use the same offset when resuming.


The 47 actual controller samples in CI 52450522996 produced no extra central contact penetrations or closure regressions. For the near-frontal nonblink samples, the smile-activation bins 0, 1 and 2 gave median L/R apertures 10.98/11.42, 10.54/11.07 and 9.99/10.36 rig mm. These are not matched reference poses. This makes insufficient smile-associated lower-lid lift a candidate explanation, not a verified static orbital mismatch. Two bounded response candidates (1.2 and 2.0 rig mm total peak aperture reduction, 75% lower lid and 25% upper, slightly stronger on anatomical R) are evaluated on the same actual controller frames. Neither is applied to runtime; compare contact and aperture evidence, then validate a matched expression and GPU soft-tissue coupling before choosing a response.

## Pupil-relative lid response sensitivity

Aperture alone cannot tell whether an upper lid is too high or a lower lid too low. The native unglassed reference was rechecked at 972×1267; approximate upper/lower exposures about the pupil are R 3.75/4.07 and L 3.44/4.69 projected rig units after eye-axis normalization (at least ±1.25 marking/pose uncertainty). The diagnostic now samples each controller bin in both halves of the time window, tests four upper/lower lift splits at two amplitudes, and scores each margin separately at the projected optical axis using 9.5 and 12.6 rig-unit pupil depths. This brackets a simple optical projection assumption, not a refracted camera render. The existing live contact and closure checks are now explicit assertions, not just logged measurements. All response variants remain unapplied pending pose-matched validation. Do not treat the reference as a neutral expression or tune the orbital mesh to this metric alone.


## Optional smile-lid comparison, 29 December

CI 52462406052 passed after repair of the pupil-margin diagnostic. On ten near-frontal smiling controller samples, the 2-unit response split 25% upper/75% lower reduced median pupil-relative error from 1.225 to 0.722 at the 9.5-depth assumption and 1.231 to 0.752 at 12.6. All ten improved at both assumed depths; no extra significant contact penetrations were recorded. The 50% split was less consistent across depths. These are approximate, unmatched-expression comparisons, not identity scores.

A historical opt-in preview query was briefly added in fb6ae5af. It has been removed because the exact helper failed independent motion-topology checks (see quarantine below). The helper remains available only to offline diagnostics. Default behavior, underlying anatomy, optional glasses and photo calibration remain unchanged.


## Smile-lid response quarantine: dynamic geometry safety, 29 December

Exact Candidate B (2 units, 25% upper/75% lower) has been independently tested with the native helper itself. In actual nine-frame mild/grin controller clips it produced up to 33/27 relative normal reversals, minimum triangle area ratios 0.0584/0.0350, and 41/44 new previously-aligned opposing significant neighbor pairs (both baseline areas >=0.01 rig mm²). In 360 synthetic poses it dropped to 0.01835 relative area with 39 reversals and 39 significant new opposite pairs. Central wet-edge penetration remained unchanged, demonstrating why contact alone is insufficient. Relative normal change alone is not proof of inversion; actual area compression and newly opposing neighbors confirm the reason for quarantine. At actual resting warmup pose, cheek activation was 0.58877 and closure 0.02052: the helper would change resting lower lid parameters by 1.2223/1.6537 rig units (L/R), contrary to rest-preserving intent; the hypothetical enabled rest pose also exhibited 46 relative normal reversals, 8 relative area collapses, and 56 newly opposing adjacency pairs under the same guard. Do not enable a browser query or runtime path for this helper.

The four production routing files were restored to the previously WebGPU-verified default. The underlying neutral age-32 mesh and 88 default CPU pose sequence were exact byte/hash matches to that baseline. The new `smile_lids_runtime_guard.mjs` invoked by this verification script scans production sources to forbid any public helper/query routing, and measures actual controlled triangle/adjacency safety alongside original contact checks. Numeric aperture/margin fitting is only an advisory proxy. Any future reinstatement would require independent held-out dynamic topology, contact, closure/rest identity, and matched-expression rendered validation; no automatic promotion based on scalar aperture gains. The source helper is retained for offline research, not a shipped option.


## Independent upper/lower response sweep, 29 December

The original eight-strength sweep (CI 52475100159) confirmed the quarantine: only strengths 0.05 and 0.1 were topology-safe on every controlled frame, with median central aperture reductions just 0.013 and 0.026 rig units. Neither preserved the autonomous warmup pose. The 2-unit response was safe in only 2/18 controlled frames and had a worst relative area of 0.035. These central curve measurements are not matched-pupil projections. The independent two-seed sweep now compares 30 amplitude/allocation combinations on 20 additional controller samples plus two idle poses, without modifying the live anatomy. In addition to net penetration count it tests newly penetrating individual samples (a constant total count could hide a new intersection). Idle is the actual autonomous warmup pose, not a neutral-expression photograph. Do not interpret this as a pose-matched likeness metric or promote any variant from this audit alone. The five originals stay private; actual rendered matched-expression validation is still required.


## Final independent motion and optical sensitivity, 29 December

CI 52484140425 passed the new 30-combination upper/lower split sweep. Across two independent seeded clips (20 controlled samples per combination plus two idle samples), only three variants were topology-safe in all 20 samples (0.1 peak strength with upper shares .5/.75/1). Their median central aperture reductions were only 0.042–0.043 rig units and none preserved idle identity. No variant met both constraints. Keep smileLids32 quarantined. The exact neutral mesh retained zero flips across 329,984 render triangles, minimum relative area 0.4016, silhouette MAE 3.4344 versus 5.2844 pre-fit. The independent 64-trial bootstrap again saturated jaw controls 2, 3, 8; all four held-out jaw selections preferred the original strengths.

Run `OPENBLAS_NUM_THREADS=1 python glasses_sensitivity.py` from this directory for the new camera-only optical stress test. The two glasses views receive separate hypothetical apparent IPD shifts of -4/0/+4%, and a common local magnification of -5/0/+5% around the pupil. This is a 27-case sensitivity grid, not measured lens optics; all original image files remain private. In the locally completed run, nominal nasal-tip displacement relative to the prior was -3.752 vertical and -0.684 depth. Across the grid its additional changes stayed within +/-0.36 rig units, alar changes within +/-0.42, while chin height varied -1.067/+1.211 and inner-canthus lateral position -0.970/+0.893. The unglassed same-fit reprojection score ranged 2.235–2.414 and 3.731–3.949 rig units in the two views; these views are part of the fit, not a true held-out evaluation. This supports retaining the current nasal and jaw fields, not prescribing further neutral changes.

The branch-only software WebGPU diagnostic builds and runs a reduced-resolution age-32 scene on localhost in Chromium with SwiftShader; it does not deploy or read originals. The first attempt (52484737676) built successfully, found a fallback WebGPU adapter, but the scene worker failed with GPUPipelineError: A valid external Instance reference no longer exists, before age/physics readiness. A single retry removes the competing main-thread adapter request, disables the GPU watchdog for this test only, builds from the lockfile before installing the test package and fails fast on a renderer-reported initialization failure. A successful software test would still not establish visual likeness, hardware performance or Cloudflare preview correctness.
