import matplotlib
# matplotlib.use('Agg')
 
import matplotlib.pyplot as plt
import numpy as np

# Data for plotting
models = ['RegDG', 'CHMAM', 'ReCoSa', 'Transformer', 'NEXUS', 'VHRED+BOW', 'Seq2Seq+Att']
ppl = [
    [0.8, 0.9, 1.1, 1.3, 1.6, 1.8, 2.3],
    [1.0, 1.1, 1.3, 1.5, 1.8, 2.1, 2.9],
    [1.2, 1.3, 1.5, 1.7, 2.0, 2.2, 3.1],
    [1.1, 1.2, 1.4, 1.6, 1.9, 2.3, 3.4],
    [1.3, 1.4, 1.6, 1.8, 2.1, 2.5, 3.7],
    [1.0, 1.5, 1.8, 2.1, 2.5, 2.8, 3.9],
    [1.2, 1.6, 1.9, 2.3, 2.8, 3.2, 5.2]
]

# Colors and markers
colors = ['#CD853F', '#DA70D6', '#FFB6C1', '#ADD8E6', '#00FFFF', '#800000', '#00FF00']
markers = ['*', 'o', 's', '+', 'D', 'd', 'x']

# Create the figure and axis
fig, ax = plt.subplots(figsize=(10, 6))

# Plot each model
for i, model in enumerate(models):
    ax.plot(ppl[i], label=model, color=colors[i], marker=markers[i])

# Set labels and title
ax.set_xlabel('Perturbation (Δ)', fontsize=18, fontfamily='serif')
ax.set_ylabel('PPL (10^2)', fontsize=18, fontfamily='serif')

# Set legend
ax.legend(loc='upper left', fontsize=18, frameon=True, fancybox=True, framealpha=1, edgecolor='white', borderpad=1)

# Save the plot
plt.tight_layout()
plt.show()

