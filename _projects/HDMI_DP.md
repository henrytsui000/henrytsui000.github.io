---
layout: page
title: "Visual Models for Action Policies (I)"
description: "HDMI-DP: Humanoid Loco-Manipulation with Direct Perception"
img: assets/img/projects/hdmi_dp.webp
importance: 0
category: Work
---

**Yutian Chen, Hao-Tang Tsui, Hang Xu, Pang-Chi Lo, Yu-Rou Tuan, Jiting Cai** — Carnegie Mellon University

[**Project page**](https://robolearning-25f.github.io)

<div class="row justify-content-sm-center">
    <div class="col-sm-10 mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/hdmi_dp.webp" title="HDMI-DP push-box rollouts" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Perception-only push-box rollouts in simulation (sped up).
</div>

HDMI-DP studies humanoid loco-manipulation under a **direct perception** paradigm: task-relevant states, such as object contact points and relative motion, are inferred directly from onboard egocentric camera observations instead of motion capture or privileged simulator states.

Given egocentric RGB observations, the perception module predicts

- 2D contact point locations in image space,
- the corresponding 3D contact positions via depth and camera geometry, and
- relative object motion for downstream control and state estimation.

These signals are fed directly to the humanoid controller, closing the perception–action loop. For the robot's own pose, Stereo MAC-VO runs onboard and replaces the motion-capture root pose with camera-only odometry.

### Results

Perception accuracy (3D contact points and 2D track points) and odometry drift for different egocentric camera fields of view:

| FOV   | 3D distance [cm] ↓ | 2D error [px] ↓ | t<sub>rel</sub> [cm/frame] | r<sub>rel</sub> [deg/frame] |
| ----- | ------------------ | --------------- | -------------------------- | --------------------------- |
| 69.4° | 0.384 ± 0.175      | 0.272 ± 0.171   | 2.210 ± 5.330              | 1.873 ± 2.537               |
| 90°   | 0.626 ± 0.289      | 0.278 ± 0.197   | 1.402 ± 2.021              | 1.506 ± 2.108               |

Track-point estimation stays stable over long-horizon interactions, supporting closed-loop, perception-driven control without external sensing infrastructure. See the [project page](https://robolearning-25f.github.io) for videos, error profiles, and odometry benchmarks.
