---
layout: page
title: "Visual Models for Action Policies (II)"
description: "Let Him Cook: Is the perception model ready to cook in a real-time game?"
img: assets/img/projects/let_him_cook.webp
importance: 1
category: Work
---

_Course project, CMU 16-824 Visual Learning and Recognition._ Part II of my series on **visual models for action policies**. In [Part I (HDMI-DP)](/projects/HDMI_DP/), a humanoid acted on perception trained for one specific task. Here we ask the general question: **is a perception model ready to see well enough to act in a real-time game?**

[**Play it in your browser**](http://128.2.194.101:8000/)

<div class="row justify-content-sm-center">
    <div class="col-sm-10 mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/let_him_cook.webp" title="Let Him Cook gameplay" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    A human player cooking together with our pixel-trained PPO agent in the Asymmetric Advantages kitchen.
</div>

### Why cooking

Cooperative cooking games are a standard benchmark for human–AI coordination, but agents on them are almost always handed the **game state** (who is where, what is in each pot) directly. Real embodied agents never get that: they only see pixels. We take the state away and keep only the screen.

### Setup

- **A real-time 3D renderer** on top of the grid-world game logic, running headless for parallel RL training, with both a **fixed** camera and a **follow** camera that tracks the two chefs like a real video game.
- **Three kinds of players:** state-based PPO agents (the upper bound), PPO agents trained from rendered frames only, and VLMs (Qwen-VL) that play from screenshots.
- **State probing:** probes on the policy's visual features measure how much of the true game state the agent recovers over the course of training.
- **A playable website:** play solo, with a scripted helper, or with our trained agent, on a laptop or a phone, with per-kitchen leaderboards and live spectating.

### Is it ready? Three answers

1. **Off-the-shelf VLMs: not yet.** Playing only from screenshots, they can barely cook.
2. **Learning from pixels: yes.** A simple PPO agent that sees only the screen plays as well as the state-based agents.
3. **Does it really understand the scene? Only partly.** With a fixed camera, reading the state is easy: the model just learns where things are on fixed pixels. Once the camera moves, as in a real game, it becomes much harder. The agent's features also become more predictive of the game state just as its score takes off, which suggests perception comes first.

<div class="row justify-content-sm-center">
    <div class="col-sm-8 mt-3 mt-md-0">
        {% include figure.liquid path="assets/img/projects/let_him_cook_probe.png" title="Score vs. state probe during training" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Pixel PPO agent on Cramped Room: game score (top) and how well its visual features predict the per-tile game state (bottom) during training.
</div>

### Takeaway

Overcooked is a proxy for embodied agents. Before an agent can act in the world, it first has to understand what it sees, and that part is not solved once the view starts moving.
