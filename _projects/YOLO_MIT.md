---
layout: page
title: YOLO-MIT
description: An MIT-licensed implementation of YOLOv9, YOLOv7, and YOLO-RD
img: assets/img/projects/yolo_mit.jpg
importance: 4
category: Work
related_publications: true
---

[**GitHub**](https://github.com/MultimediaTechLab/YOLO) · [**Docs**](https://yolo-docs.readthedocs.io/en/latest/) · [**Hugging Face demo**](https://huggingface.co/spaces/henry000/YOLO)

The original YOLOv7 and YOLOv9 code bases were released under GPL-3.0, which keeps them out of many research and industry projects. During my time at Academia Sinica with Prof. [Mark Liao](https://scholar.google.com/citations?user=_IXt8boAAAAJ) and Dr. [Chien-Yao Wang](https://github.com/WongKinYiu), I rewrote the official models from scratch as **YOLO-MIT**, a clean, modular implementation released under the **MIT license**. I'm the lead developer and maintainer; the repository has grown to **1.7k+ GitHub stars**.

<div class="row justify-content-sm-center">
    <div class="col-sm-8 mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/yolo_mit.jpg" title="YOLO-MIT inference" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Inference with a pretrained YOLOv9 model.
</div>

### Highlights

- **One code base, three model families:** YOLOv9 {% cite wang2024yolov9 %}, YOLOv7, and YOLO-RD {% cite tsui2024yolord %}, with pretrained weights.
- **Train, validate, infer, deploy** from a single entry point configured with Hydra; validation exports COCO-format JSON.
- **Fast inference** through ONNX and TensorRT export, on CUDA, CPU, or Apple MPS.
- **Easy to use:** `pip install git+https://github.com/WongKinYiu/YOLO.git`, then `yolo task.data.source=0` runs on a webcam, video, image, or folder.
- **Tested:** CI for both developer mode (build and test) and deploy mode (validation and inference), plus documentation on Read the Docs.
