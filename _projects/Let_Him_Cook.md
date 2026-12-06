---
layout: page
title: Let Him Cook
description: "Visual Models for Action Policies (II) — Is the perception model ready to cook in a real-time game?"
img: assets/img/projects/let_him_cook.webp
importance: 0
category: Work
---

_Course project, CMU 16-824 Visual Learning and Recognition._ The second project in my series on **visual models for action policies**, following [HDMI-DP](/projects/HDMI_DP/) (I).

[**Play it in your browser**](http://128.2.194.101:8000/)

<div class="row justify-content-sm-center">
    <div class="col-sm-10 mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/let_him_cook.webp" title="Let Him Cook gameplay" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    A human player cooking together with our pixel-trained PPO agent in the Asymmetric Advantages kitchen.
</div>

Cooperative cooking games are a standard benchmark for human–AI coordination, but agents on them are almost always given the **game state** (who is where, what is in each pot) directly. Real embodied agents never get that: they only see pixels. **Let Him Cook** asks whether perception models are ready to play from the screen alone.

### What we built

- **A real-time 3D renderer** on top of the grid-world game logic, running headless for parallel RL training, with both a **fixed** camera and a **follow** camera that tracks the two chefs like a real video game.
- **Pixel-only agents.** PPO agents trained from rendered frames only, compared with state-based agents and with VLMs (Qwen-VL) that play from screenshots.
- **State probing.** Probes on the policy's visual features measure how much of the true game state the agent recovers over the course of training.
- **A playable website.** Play solo, with a scripted helper, or with our trained agent, on a laptop or a phone, with per-kitchen leaderboards and live spectating.

### Takeaways

1. **Pixels are enough.** VLMs that only see the screen can barely play, but a simple PPO agent trained on pixels alone plays as well as the state-based agents.
2. **Reading the state is easy, but only with a fixed camera.** With a fixed view the model just learns where things are on fixed pixels; once the camera moves, as in a real game, it becomes much harder.
3. **Hypothesis: perception comes first.** The agent's features become more predictive of the game state as its score takes off. Overcooked is a proxy for embodied agents: before an agent can act in the world, it first needs to understand what it sees.

<div class="row justify-content-sm-center">
    <div class="col-sm-8 mt-3 mt-md-0">
        {% include figure.liquid path="assets/img/projects/let_him_cook_probe.png" title="Score vs. state probe during training" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Pixel PPO agent on Cramped Room: game score (top) and how well its visual features predict the per-tile game state (bottom) during training.
</div>
