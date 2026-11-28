---
title: My first real blog
description: Loading the palmerpenguins dataset with pandas and plotting penguin counts per species with matplotlib.
pubDate: 2026-05-27
tags: [python, data-viz]
---

The palmerpenguins dataset is **always** useful.

```python
from palmerpenguins import load_penguins
import pandas as pd
import numpy as np

penguins_df = load_penguins()
penguins_cleaned_df = penguins_df.dropna()

species_counts = penguins_cleaned_df['species'].value_counts()
```

## Showing Matplotlib charts

We can display matplotlib charts directly:

```python
import matplotlib.pyplot as plt

plot = plt.figure()
plot.set_figwidth(6)
plot.set_figheight(3)

plt.bar(species_counts.index, species_counts.values)
```

![Bar chart of penguin counts per species after dropping rows with missing values: Adelie has the most, then Gentoo, then Chinstrap.](./matplotlib_bar.png)

And save the figure for later:

```python
plot.savefig("matplotlib_bar.png")
```
