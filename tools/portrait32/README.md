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
